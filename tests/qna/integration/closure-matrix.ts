import {freshAdminRPC,freshAdminArgs} from '../../auth/admin-form-fixture';
import { canonicalLocalMigrationVersions } from "../../auth/integration/local-stack";
import { moderationRPC } from "./moderation-preconditions";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { qnaFixtures, png, jpeg } from "./fixture";
import { pendingConversionFixture } from "./moderation-pending-fixture";
import { convertQnaEvidenceVault } from "../../../src/platform/qna/evidence-vault-conversion";
import { openQnaEvidenceDelivery } from "../../../src/platform/qna/evidence-vault";
import { createAnswer } from "../../../src/qna/write";

let stage="startup";
const hash=(bytes:Uint8Array)=>createHash("sha256").update(bytes).digest("hex");
async function run(){
  const f=await qnaFixtures(),{sql,admin,users:[a,b,u,m]}=f,urls:{url:string;digest:string}[]=[];
  const rpc=async(client:typeof a.client,name:string,args:Record<string,unknown>)=>{const r=await moderationRPC(client, name,args);assert.equal(r.error?.code??null,null,name);return r.data;};
  const review=async(kind:string,id:string)=>{const receipt=await rpc(u.client,"submit_qna_report",{p_target_kind:kind,p_context_kind:kind,p_context_id:id,p_reason_code:"privacy",p_explanation:"합성 완료조건 검증"});const c=(await sql`select case_id,version from qna_private.report_cases where receipt_id=${receipt.receipt_id}`)[0];return rpc(m.client,"moderate_qna_report",{p_case_id:c.case_id,p_expected_version:c.version,p_operation:"review",p_safe_reason:null,p_internal_reason:null});};
  const moderate=(c:any,operation:string)=>rpc(m.client,"moderate_qna_report",{p_case_id:c.case_id,p_expected_version:c.version,p_operation:operation,p_safe_reason:"안전한 검증 사유",p_internal_reason:null});
  let finishAuthority:Record<string,unknown>={};
  const finish=(c:any)=>rpc(m.client,"finalize_qna_hide",{p_action_id:c.action_id,p_expected_version:c.version,...finishAuthority});
  try{
    assert.deepEqual((await sql`select version from supabase_migrations.schema_migrations order by version`).map(r=>r.version),canonicalLocalMigrationVersions());
    await sql`update auth_private.member_verifications set state='verified',verified_cohort=26 where account_id=any(${[a.account_id,b.account_id]}::uuid[])`;
    await sql`insert into auth_private.account_capabilities values(${m.account_id},'qna_moderator')`;
    const p=await pendingConversionFixture(f);
    const images:{id:string;answer:string;revision:string;bytes:Uint8Array;mime:string}[]=[{id:p.evidenceId,answer:p.answerId,revision:(await sql`select revision_id from qna_private.answers where answer_id=${p.answerId}`)[0].revision_id,bytes:png,mime:"image/png"}];
    const legacy=async(answer:string,bytes:Uint8Array,mime:string)=>{
      const eid=await rpc(b.client,"begin_qna_evidence",{p_question_id:p.questionId,p_mime_type:mime,p_byte_size:bytes.length});
      assert.equal((await admin.storage.from("qna-evidence").upload(eid,bytes,{contentType:mime,upsert:false})).error,null);
      await sql.begin(async tx=>{
        await tx`update qna_private.evidence_uploads set state='attached' where upload_id=${eid}`;
        await tx`update qna_private.answers set answer_type='official',source_description='합성 원본',evidence_upload_id=${eid} where answer_id=${answer}`;
        await tx`insert into qna_private.evidence_object_map(evidence_id,state) values(${eid},'legacy')`;
        await tx`insert into qna_private.evidence_conversion_journal(evidence_id,source_path) values(${eid},${eid})`;
        await tx`insert into qna_private.retired_evidence_paths(bucket_id,object_name) values('qna-evidence',${eid})`;
      });
      const revision=(await sql`select revision_id from qna_private.answers where answer_id=${answer}`)[0].revision_id;
      images.push({id:eid,answer,revision,bytes,mime});
    };
    await legacy(p.answerId,jpeg,"image/jpeg");
    const second=await createAnswer(b.client,{question_id:p.questionId,body:"두번째 하위 답변",answer_type:"opinion"});await legacy(second,png,"image/png");
    const none=await createAnswer(a.client,{question_id:p.questionId,body:"이미지 없는 하위 답변",answer_type:"opinion"});
    await rpc(a.client,"set_qna_acceptance",{p_question_id:p.questionId,p_answer_id:p.answerId,p_expected_event_id:null});
    await rpc(a.client,"set_qna_helpfulness",{p_answer_id:p.answerId,p_expected_revision_id:images[1].revision,p_value:"helpful",p_expected_event_id:null});
    await rpc(a.client,"set_qna_currentness",{p_answer_id:p.answerId,p_expected_revision_id:images[1].revision,p_value:"changed",p_expected_token:null});
    const snapshot=()=>sql`select jsonb_build_object(
      'questions',(select jsonb_agg(to_jsonb(q)) from qna_private.questions q where question_id=${p.questionId}),
      'answers',(select jsonb_agg(to_jsonb(x) order by answer_id) from qna_private.answers x where question_id=${p.questionId}),
      'history',(select jsonb_agg(to_jsonb(r) order by r.answer_id,r.revision_number) from qna_private.answer_revisions r join qna_private.answers a using(answer_id) where a.question_id=${p.questionId}),
      'accepted',(select jsonb_agg(to_jsonb(e)) from qna_private.acceptance_events e where question_id=${p.questionId}),
      'helpful',(select jsonb_agg(to_jsonb(e)) from qna_private.helpfulness_events e where answer_id=${p.answerId}),
      'currentness',(select jsonb_agg(to_jsonb(e)) from qna_private.currentness_events e where answer_id=${p.answerId})) value`;
    const original=await snapshot();
    for(const image of images){
      const one=await admin.storage.from("qna-evidence").createSignedUrl(image.id,3600),bulk=await admin.storage.from("qna-evidence").createSignedUrls([image.id],3600);
      assert.ok(one.data?.signedUrl&&bulk.data?.[0]?.signedUrl);
      urls.push({url:one.data.signedUrl,digest:hash(image.bytes)},{url:bulk.data[0].signedUrl,digest:hash(image.bytes)});
      const versions=await sql`select to_jsonb(o)->>'version' version from storage.objects o where bucket_id='qna-evidence' and name=${image.id}`;
      for(const v of versions)if(v.version){const signed=await admin.storage.from("qna-evidence").createSignedUrl(image.id,3600,{versionId:v.version});assert.ok(signed.data?.signedUrl);urls.push({url:signed.data.signedUrl,digest:hash(image.bytes)});}
    }
    const fresh=async(closed:boolean)=>{for(const entry of urls){const r=await fetch(entry.url,{cache:"no-store",headers:{"Cache-Control":"no-cache",Pragma:"no-cache"},signal:AbortSignal.timeout(10000)}),h=hash(new Uint8Array(await r.arrayBuffer()));if(closed){assert.ok([400,401,403,404,410].includes(r.status));assert.notEqual(h,entry.digest);}else{assert.equal(r.status,200);assert.equal(h,entry.digest);}}};
    const parentReview=await review("question",p.questionId),noneReview=await review("answer",none);
    const answerState=await p.state(),answer=await moderate({case_id:p.caseId,version:answerState.version},"hide"),parent=await moderate(parentReview,"hide");
    assert.equal((await moderate(noneReview,"hide")).completion,"complete","No-image answer has no invented conversion dependency");
    const waiting=async(label:string)=>{
      assert.equal((await finish(answer)).completion,"waiting");assert.equal((await finish(parent)).completion,"waiting");
      assert.equal((await p.state()).visibility,"closing");
      assert.equal((await sql`select count(*)::int n from qna_private.moderation_actions where case_id=any(${[answer.case_id,parent.case_id]}::uuid[])`)[0].n,0);
      for(const image of images){const r=await f.anon.rpc("get_qna_answer_revision",{p_answer_id:image.answer,p_revision_id:image.revision});assert.equal(r.error,null);assert.equal(r.data.hidden,true);}
      console.log("PASS actual038 interrupted closure: "+label);
    };
    stage="before copy and partial inventory";await fresh(false);await waiting(stage);
    const ids=images.map(i=>i.id);assert.deepEqual((await sql`select evidence_id from qna_private.evidence_conversion_journal where state<>'closed' order by evidence_id`).map(r=>r.evidence_id),[...ids].sort());
    const fault=async(path:string,method:string)=>{
      const originalFetch=globalThis.fetch;let hits=0;
      globalThis.fetch=async(input,init)=>{const url=new URL(typeof input==="string"?input:input instanceof URL?input.href:input.url);if(url.origin===f.target.url&&url.pathname===path&&init?.method===method){hits++;throw new TypeError("Owned synthetic transport interruption");}return originalFetch(input,init);};
      try{const r=await convertQnaEvidenceVault(f.env,50);assert.equal(r.converted,0);assert.equal(r.blocked,3);assert.ok(hits>=3);return r;}finally{globalThis.fetch=originalFetch;}
    };
    stage="copy transport failure";assert.deepEqual((await fault("/storage/v1/object/copy","POST")).failures,["copy_failed","copy_failed","copy_failed"]);await fresh(false);await waiting(stage);
    const maps=await sql`select evidence_id,vault_path from qna_private.evidence_object_map where evidence_id=any(${ids}::uuid[])`;
    for(const map of maps){const image=images.find(i=>i.id===map.evidence_id)!,bad=image.bytes.slice();bad[bad.length-1]^=255;assert.equal((await admin.storage.from("qna-evidence-vault").upload(map.vault_path,bad,{contentType:image.mime,upsert:false})).error,null);}
    stage="copied bytes fail SHA verification";const corrupt=await convertQnaEvidenceVault(f.env,50);assert.equal(corrupt.converted,0);assert.deepEqual(corrupt.failures,["integrity_failed","integrity_failed","integrity_failed"]);await fresh(false);await waiting(stage);
    assert.equal((await admin.storage.from("qna-evidence-vault").remove(maps.map(x=>x.vault_path))).error,null);
    stage="verified copy survives source deletion failure";assert.deepEqual((await fault("/storage/v1/object/qna-evidence","DELETE")).failures,["retire_failed","retire_failed","retire_failed"]);await fresh(false);await waiting(stage);
    stage="source closed but journal unfinished";assert.deepEqual((await fault("/rest/v1/rpc/close_qna_evidence_conversion","POST")).failures,["closure_failed","closure_failed","closure_failed"]);await fresh(true);await waiting(stage);
    await sql`delete from auth_private.account_capabilities where account_id=${m.account_id} and capability='qna_moderator'`;
    assert.equal((await freshAdminRPC(m.client,"finalize_qna_hide",{p_action_id:parent.action_id,p_expected_version:parent.version})).error?.code,"42501");
    await sql`insert into auth_private.account_capabilities values(${m.account_id},'qna_moderator')`;
    stage="retry and concurrent repeated finalization";
    assert.equal((await moderationRPC(m.client,"finalize_qna_hide",{p_action_id:parent.action_id,p_expected_version:parent.version})).error?.code,"40001","Saved finalize request stays invalid after role ABA");
    finishAuthority=await freshAdminArgs(m.client,"finalize_qna_hide");
    const [conversion]=await Promise.all([convertQnaEvidenceVault(f.env,50),finish(parent)]);assert.deepEqual(conversion,{converted:3,blocked:0,failures:[]});
    const done=await finish(parent);assert.equal(done.completion,"complete");assert.deepEqual(await finish(parent),done);
    const childDone=await finish(answer);assert.equal(childDone.completion,"complete");await fresh(true);
    for(const image of images){await assert.rejects(openQnaEvidenceDelivery(f.env,f.anon,image.answer,image.revision));assert.ok((await admin.storage.from("qna-evidence").upload(image.id,image.bytes,{contentType:image.mime,upsert:true})).error);}
    await moderate(done,"restore");await moderate(childDone,"restore");
    for(const image of images){const delivery=await openQnaEvidenceDelivery(f.env,f.anon,image.answer,image.revision);try{assert.equal(hash((await delivery.read()).bytes),hash(image.bytes));}finally{await delivery.finishAfterResponse();}}
    assert.equal((await sql`select state from qna_private.content_visibility where kind='answer' and target_id=${none}`)[0].state,"hidden");
    await fresh(true);assert.deepEqual(await snapshot(),original);assert.deepEqual(await convertQnaEvidenceVault(f.env,50),{converted:0,blocked:0,failures:[]});
    console.log(JSON.stringify({result:"PASS actual038 closure matrix",images:images.length,oldSignedURLs:urls.length,currentAndHistorical:true,multipleChildren:true,noImageCompletes:true,copyHashRetireJournalFaults:true,retryPreservesIDsRevisionsVotes:true,permanentOldPathDenial:true,ordinaryHiddenDeliveryDenied:true,capabilityRevokedDenied:true,tokensSuppressed:true}));
  }finally{await f.cleanup();}
}
run().catch((e:{name?:string;code?:string;stack?:string})=>{console.error(JSON.stringify({result:"FAIL actual038 closure matrix",stage,errorClass:e.name,code:e.code,source:e.stack?.match(/closure-matrix\.ts:\d+:\d+/)?.[0],sensitiveDetailsSuppressed:true}));process.exitCode=1;});
