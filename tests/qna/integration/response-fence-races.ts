import {freshAdminSQL} from '../../auth/admin-form-fixture';
import { moderationRPC } from "./moderation-preconditions";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type postgres from "postgres";
import { qnaFixtures, png, jpeg } from "./fixture";
import { createQuestion, createAnswer } from "../../../src/qna/write";
import { editAnswer } from "../../../src/qna/revisions";
import { evidenceStorage } from "../../../src/platform/qna/evidence-storage";

function latch() { let release!: () => void; const promise = new Promise<void>(resolve => { release = resolve; }); return { promise, release }; }
let stage = "startup";
async function run() {
  const f = await qnaFixtures(), { sql, users: [a,b,u,m] } = f, worker = randomUUID();
  const releases: (() => void)[] = [], permits: string[] = [];
  const rpc = async (client: typeof a.client, name: string, args: Record<string, unknown>) => {
    const r = await moderationRPC(client, name,args); assert.equal(r.error?.code ?? null,null,name); return r.data;
  };
  const asRole = <T>(role: "authenticated" | "service_role", identity: string | null, action: (tx: postgres.TransactionSql) => Promise<T>) => sql.begin(async tx => {
    await tx.unsafe(`set local role ${role}`); await tx`select set_config('request.jwt.claim.sub',${identity ?? ""},true)`; return action(tx);
  });
  const held = async <T>(role: "authenticated" | "service_role", identity: string | null, action: (tx: postgres.TransactionSql) => Promise<T>) => {
    const ready=latch(), release=latch(); releases.push(release.release); let result!: T;
    const job=asRole(role,identity,async tx=>{result=await action(tx);ready.release();await release.promise;});
    await Promise.race([ready.promise,job]); return {result,release:async()=>{release.release();await job;}};
  };
  const blocked = async (fragment: string) => {
    for(let n=0;n<100;n++) { if((await sql`select exists(select 1 from pg_stat_activity where wait_event_type='Lock' and query like ${'%'+fragment+'%'} and pid<>pg_backend_pid()) yes`)[0].yes) return; await new Promise(r=>setTimeout(r,30)); }
    assert.fail("Expected real PostgreSQL lock contention: "+stage);
  };
  const moderate = (c: any, op: string) => moderationRPC(m.client, "moderate_qna_report", {p_case_id:c.case_id,p_expected_version:c.version,p_operation:op,p_safe_reason:"합성 안전 사유",p_internal_reason:null});
  const done = async(c:any,op:string)=>{const r=await moderate(c,op);assert.equal(r.error,null);return r.data;};
  try {
    await sql`update auth_private.member_verifications set state='verified',verified_cohort=26 where account_id=any(${[a.account_id,b.account_id]}::uuid[])`;
    await sql`insert into auth_private.account_capabilities values(${m.account_id},'qna_moderator'),(${a.account_id},'qna_moderator')`;
    const qid=await createQuestion(a.client,{title:`응답 경계 ${f.tag}`,body:"합성 경쟁 검증",category:"academic"});
    const aid=await createAnswer(b.client,{question_id:qid,body:"과거 근거",answer_type:"official",source_description:"합성 출처"},{bytes:png,mimeType:"image/png"},evidenceStorage(f.env));
    const first=(await sql`select revision_id from qna_private.answers where answer_id=${aid}`)[0].revision_id;
    let revision=await editAnswer(b.client,{question_id:qid,answer_id:aid,expected_revision_id:first,body:"현재 근거",answer_type:"official",source_description:"현재 출처"},{bytes:jpeg,mimeType:"image/jpeg"},evidenceStorage(f.env));
    const receipt=await rpc(u.client,"submit_qna_report",{p_target_kind:"answer",p_context_kind:"answer",p_context_id:aid,p_reason_code:"privacy",p_explanation:"합성 경쟁 신고"});
    const initialCase=(await sql`select case_id,version from qna_private.report_cases where receipt_id=${receipt.receipt_id}`)[0];
    const twoModerators=await Promise.all([moderate(initialCase,"review"),moderationRPC(a.client, "moderate_qna_report",{p_case_id:initialCase.case_id,p_expected_version:initialCase.version,p_operation:"review",p_safe_reason:"합성 안전 사유",p_internal_reason:null})]);
    assert.equal(twoModerators.filter(r=>!r.error).length,1);assert.equal(twoModerators.filter(r=>r.error?.code==="40001").length,1);
    let c=twoModerators.find(r=>!r.error)!.data;
    console.log("PASS actual039: two distinct moderators race one version; one review commits and the other conflicts");
    const admit=async(identity:string|null=null,mode="public")=>{const r=await rpc(f.admin,"begin_qna_evidence_delivery",{p_answer_id:aid,p_revision_id:first,p_auth_user_id:identity,p_mode:mode,p_worker_id:worker});permits.push(r.permit_id);return r.permit_id as string;};
    const finish=(id:string)=>rpc(f.admin,"finish_qna_evidence_delivery",{p_permit_id:id,p_worker_id:worker});
    stage="revalidation/hide serialization";
    const permit=await admit();
    for(const client of [f.anon,a.client,m.client]) assert.equal((await client.rpc("revalidate_qna_evidence_delivery",{p_permit_id:permit,p_worker_id:worker})).error?.code,"42501");
    const preparing=await held("service_role",null,tx=>tx`select public.revalidate_qna_evidence_delivery(${permit},${worker})`);
    const hiding=Promise.resolve(moderate(c,"hide")); await blocked("moderate_qna_report"); await preparing.release();
    const pending=await hiding;assert.equal(pending.error,null);assert.equal(pending.data.completion,"waiting");
    assert.equal((await f.admin.rpc("revalidate_qna_evidence_delivery",{p_permit_id:permit,p_worker_id:worker})).error?.code,"P0002");
    await finish(permit);c=await rpc(m.client,"finalize_qna_hide",{p_action_id:pending.data.action_id,p_expected_version:pending.data.version});assert.equal(c.completion,"complete");
    console.log("PASS actual039: service-only revalidation locks hide; closing denies previously admitted historical image; unfinished permit fences completion");

    stage="simultaneous hide/restore";
    const races=await Promise.all([moderate(c,"hide"),moderate(c,"restore")]);
    assert.equal(races[1].error,null);assert.ok(!races[0].error || races[0].error.code==="40001");c=races[1].data;
    assert.equal((await sql`select state from qna_private.content_visibility where kind='answer' and target_id=${aid}`)[0].state,"visible");
    assert.equal((await moderate(pending.data,"restore")).error?.code,"40001");
    console.log("PASS actual039 G: simultaneous hide/restore serializes and stale versions cannot reverse the newer decision");

    stage="author edit commits before hide";
    const editing=await held("authenticated",b.id,tx=>tx`select public.edit_qna_answer(${aid},${revision},'경쟁 수정 본문','official','수정 출처',null,null) id`);
    const afterEdit=Promise.resolve(moderate(c,"hide"));await blocked("moderate_qna_report");await editing.release();
    revision=editing.result[0].id;const hidden=await afterEdit;assert.equal(hidden.error,null);assert.equal(hidden.data.completion,"complete");
    for(const rid of [first,revision]) assert.equal((await f.admin.rpc("begin_qna_evidence_delivery",{p_answer_id:aid,p_revision_id:rid,p_auth_user_id:null,p_mode:"public",p_worker_id:worker})).error?.code,"P0002");
    c=await done(hidden.data,"restore");
    stage="hide commits before author edit";
    const heldHide=await held("authenticated",m.id,tx=>tx.unsafe(freshAdminSQL("select public.moderate_qna_report($1,$2,'hide','합성 안전 사유',null,(public.get_qna_moderation_case($3)->>'target_visibility_version')::uuid,null) value"),[c.case_id,c.version,c.case_id]));
    const lateEdit=b.client.rpc("edit_qna_answer",{p_answer_id:aid,p_expected_revision_id:revision,p_body:"뒤늦은 수정",p_answer_type:"official",p_source_description:"출처",p_experience_period:null,p_evidence_upload_id:null}).then(r=>r);
    await blocked("edit_qna_answer");await heldHide.release();const denied=await lateEdit;
    console.log(JSON.stringify({check:"hide-first edit result",code:denied.error?.code ?? null,revisionChanged:(await sql`select revision_id from qna_private.answers where answer_id=${aid}`)[0].revision_id!==revision,visibility:(await sql`select state from qna_private.content_visibility where kind='answer' and target_id=${aid}`)[0].state}));
    assert.equal(denied.error?.code,"P2501");
    assert.equal((await sql`select revision_id from qna_private.answers where answer_id=${aid}`)[0].revision_id,revision);
    console.log("PASS actual039: both author edit/hide lock orders protect current and historical evidence without changing archived IDs");

    stage="moderator capability withdrawn between admission and response";
    const moderatorPermit=await admit(m.id,"moderator");
    const checked=await held("service_role",null,tx=>tx`select public.revalidate_qna_evidence_delivery(${moderatorPermit},${worker})`);
    const revoking=Promise.resolve(sql`delete from auth_private.account_capabilities where account_id=${m.account_id} and capability='qna_moderator'`);
    await blocked("account_capabilities");await checked.release();await revoking;
    assert.equal((await f.admin.rpc("revalidate_qna_evidence_delivery",{p_permit_id:moderatorPermit,p_worker_id:worker})).error?.code,"42501");
    assert.equal((await moderate(heldHide.result[0].value,"restore")).error?.code,"42501");await finish(moderatorPermit);
    console.log("PASS actual039: moderator capability rechecked after admission; revoke serializes and denies later image/control calls");
  } finally {
    for(const release of releases) release();
    // These permits were used only by this SQL probe, never by an HTTP sender.
    for(const permit of permits) await rpc(f.admin,"finish_qna_evidence_delivery",{p_permit_id:permit,p_worker_id:worker});
    await f.cleanup();
  }
}
run().catch((e:{name?:string;code?:string;stack?:string})=>{console.error(JSON.stringify({result:"FAIL actual039 races",stage,errorClass:e.name,code:e.code,source:e.stack?.match(/response-fence-races\.ts:\d+:\d+/)?.[0],sensitiveDetailsSuppressed:true}));process.exitCode=1;});
