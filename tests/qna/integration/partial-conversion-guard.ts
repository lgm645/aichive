import { canonicalLocalMigrationVersions } from "../../auth/integration/local-stack";
import { moderationRPC } from "./moderation-preconditions";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { qnaFixtures, png } from "./fixture";
import { convertQnaEvidenceVault } from "../../../src/platform/qna/evidence-vault-conversion";
import { openQnaEvidenceDelivery } from "../../../src/platform/qna/evidence-vault";
import { createQuestion, createAnswer } from "../../../src/qna/write";

// Regression gate for an interrupted legacy conversion. It is deliberately
// preserved as FAIL at037 in Evidence;038 must prevent hide
// completion while any current/historical old physical source is still open.
let stage = "startup";
async function run() {
  const f = await qnaFixtures(), { sql, users: [a,b,u,m], admin } = f;
  const rpc = async (client: typeof a.client, name: string, args: Record<string, unknown>) => {
    const r = await moderationRPC(client, name,args); assert.equal(r.error?.code ?? null,null,name); return r.data;
  };
  try {
    assert.deepEqual((await sql`select version from supabase_migrations.schema_migrations order by version`).map(r=>r.version),canonicalLocalMigrationVersions());
    await sql`update auth_private.member_verifications set state='verified',verified_cohort=26 where account_id=any(${[a.account_id,b.account_id]}::uuid[])`;
    await sql`insert into auth_private.account_capabilities values(${m.account_id},'qna_moderator')`;
    const qid=await createQuestion(a.client,{title:`중단 변환 보안 검증 ${f.tag}`,body:"생성한 합성 질문",category:"academic"});
    const aid=await createAnswer(b.client,{question_id:qid,body:"생성한 합성 답변",answer_type:"opinion"});
    const eid=await rpc(b.client,"begin_qna_evidence",{p_question_id:qid,p_mime_type:"image/png",p_byte_size:png.length});
    assert.equal((await admin.storage.from("qna-evidence").upload(eid,png,{contentType:"image/png",upsert:false})).error,null);
    const signed=await admin.storage.from("qna-evidence").createSignedUrl(eid,3600); assert.ok(!signed.error && signed.data?.signedUrl);
    // Owned synthetic rows model exactly a pre035 image whose copy/retirement
    // failed. No ordinary client can seed mappings or bypass these constraints.
    await sql.begin(async tx=>{
      await tx`update qna_private.evidence_uploads set state='attached' where upload_id=${eid}`;
      await tx`update qna_private.answers set answer_type='official',source_description='합성 출처',evidence_upload_id=${eid} where answer_id=${aid}`;
      await tx`insert into qna_private.evidence_object_map(evidence_id,state) values(${eid},'legacy')`;
      await tx`insert into qna_private.evidence_conversion_journal(evidence_id,source_path,state,last_error_code,attempts) values(${eid},${eid},'blocked','retire_failed',1)`;
      await tx`insert into qna_private.retired_evidence_paths(bucket_id,object_name) values('qna-evidence',${eid})`;
    });
    const receipt=await rpc(u.client,"submit_qna_report",{p_target_kind:"answer",p_context_kind:"answer",p_context_id:aid,p_reason_code:"privacy",p_explanation:"중단된 이전 이미지 변환의 검증용 신고"});
    const c=(await sql`select case_id,version from qna_private.report_cases where receipt_id=${receipt.receipt_id}`)[0];
    const reviewed=await rpc(m.client,"moderate_qna_report",{p_case_id:c.case_id,p_expected_version:c.version,p_operation:"review",p_safe_reason:null,p_internal_reason:"합성 보안 경계 검증"});
    stage="hide completion while old source is unretired";
    const hidden=await rpc(m.client,"moderate_qna_report",{p_case_id:c.case_id,p_expected_version:reviewed.version,p_operation:"hide",p_safe_reason:"안전한 공개 사유",p_internal_reason:"변환 실패 상태 재현"});
    const visibility=(await sql`select state from qna_private.content_visibility where kind='answer' and target_id=${aid}`)[0].state;
    const fresh=await fetch(signed.data!.signedUrl,{cache:"no-store",headers:{"Cache-Control":"no-cache","Pragma":"no-cache"},signal:AbortSignal.timeout(10000)});
    const bytes=new Uint8Array(await fresh.arrayBuffer()),original=Buffer.from(bytes).equals(Buffer.from(png));
    console.log(JSON.stringify({check:"partial-conversion hide security gate",completion:hidden.completion,visibility,new_origin_status:fresh.status,original_byte_match:original,
      source_sha256:createHash("sha256").update(png).digest("hex"),returned_sha256:createHash("sha256").update(bytes).digest("hex"),device_cache_used:false,tokensSuppressed:true}));
    assert.equal(hidden.completion,"waiting","Hide MUST remain incomplete until every legacy source/current+historical version is closed");
    assert.equal(visibility,"closing");
    const finish=()=>rpc(m.client,"finalize_qna_hide",{p_action_id:hidden.action_id,p_expected_version:hidden.version});
    assert.equal((await finish()).completion,"waiting");
    assert.equal((await finish()).completion,"waiting");
    assert.equal((await sql`select count(*)::int n from qna_private.moderation_actions where case_id=${c.case_id}`)[0].n,0);
    const snapshot=await sql`select to_jsonb(r) value from qna_private.answer_revisions r where answer_id=${aid} order by revision_number`;
    stage="retry conversion then finalization";
    assert.deepEqual(await convertQnaEvidenceVault(f.env),{converted:1,blocked:0,failures:[]});
    assert.deepEqual(await convertQnaEvidenceVault(f.env),{converted:0,blocked:0,failures:[]});
    const completed=await finish(); assert.equal(completed.completion,"complete"); assert.deepEqual(await finish(),completed);
    assert.equal((await sql`select state from qna_private.content_visibility where kind='answer' and target_id=${aid}`)[0].state,"hidden");
    const denied=await fetch(signed.data!.signedUrl,{cache:"no-store",headers:{"Cache-Control":"no-cache"}});
    const deniedBytes=new Uint8Array(await denied.arrayBuffer()); assert.ok([400,401,403,404,410].includes(denied.status)); assert.equal(Buffer.from(deniedBytes).equals(Buffer.from(png)),false);
    await assert.rejects(openQnaEvidenceDelivery(f.env,f.anon,aid));
    const restored=await rpc(m.client,"moderate_qna_report",{p_case_id:c.case_id,p_expected_version:completed.version,p_operation:"restore",p_safe_reason:"검증 후 복구",p_internal_reason:null}); assert.equal(restored.completion,"complete");
    const delivery=await openQnaEvidenceDelivery(f.env,f.anon,aid); try {assert.deepEqual((await delivery.read()).bytes,png);} finally {await delivery.finishAfterResponse();}
    const stillDenied=await fetch(signed.data!.signedUrl,{cache:"no-store"}); assert.ok([400,401,403,404,410].includes(stillDenied.status));
    assert.deepEqual(await sql`select to_jsonb(r) value from qna_private.answer_revisions r where answer_id=${aid} order by revision_number`,snapshot);
    console.log(JSON.stringify({check:"038 same partial-conversion regression after verified retry",result:"PASS",before_completion:hidden.completion,after_completion:completed.completion,old_url_status:denied.status,original_byte_match:false,restored_original_byte_match:true,device_cache_used:false,tokensSuppressed:true}));
    console.log("PASS partial conversion cannot finalize hide before legacy retirement");
  } finally { await f.cleanup(); }
}
run().catch((e:{name?:string;code?:string;stack?:string})=>{console.error(JSON.stringify({result:"FAIL AC-5 partial conversion",stage,errorClass:e.name,code:e.code,source:e.stack?.match(/partial-conversion-guard\.ts:\d+:\d+/)?.[0],sensitiveDetailsSuppressed:true}));process.exitCode=1;});
