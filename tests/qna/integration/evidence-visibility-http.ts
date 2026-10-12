import { moderationRPC } from "./moderation-preconditions";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { qnaFixtures, png, jpeg } from "./fixture";
import { disposableEdge } from "./browser-fixture";
import { createQuestion, createAnswer } from "../../../src/qna/write";
import { editAnswer } from "../../../src/qna/revisions";
import { evidenceStorage } from "../../../src/platform/qna/evidence-storage";

let stage="startup";
const digest=(b:Uint8Array)=>createHash("sha256").update(b).digest("hex");
async function run(){
  const f=await qnaFixtures(),{sql,target,users:[a,b,u,m]}=f;
  let edge:Awaited<ReturnType<typeof disposableEdge>>|undefined;
  const rpc=async(client:typeof a.client,name:string,args:Record<string,unknown>)=>{const r=await moderationRPC(client, name,args);assert.equal(r.error?.code??null,null,name);return r.data;};
  const moderate=async(c:any,op:string)=>rpc(m.client,"moderate_qna_report",{p_case_id:c.case_id,p_expected_version:c.version,p_operation:op,p_safe_reason:"안전한 합성 사유",p_internal_reason:"공개하지 않는 검증 기록"});
  const hide=async(kind:string,id:string)=>{
    const receipt=await rpc(u.client,"submit_qna_report",{p_target_kind:kind,p_context_kind:kind,p_context_id:id,p_reason_code:"privacy",p_explanation:"HTTP 근거 경계 검증"});
    const c=(await sql`select case_id,version from qna_private.report_cases where receipt_id=${receipt.receipt_id}`)[0];
    let hidden=await moderate(await moderate(c,"review"),"hide");
    for(let n=0;hidden.completion==="waiting" && n<100;n++){await new Promise(r=>setTimeout(r,20));hidden=await rpc(m.client,"finalize_qna_hide",{p_action_id:hidden.action_id,p_expected_version:hidden.version});}
    assert.equal(hidden.completion,"complete");return hidden;
  };
  try{
    await sql`update auth_private.member_verifications set state='verified',verified_cohort=26 where account_id=any(${[a.account_id,b.account_id]}::uuid[])`;
    await sql`insert into auth_private.account_capabilities values(${m.account_id},'qna_moderator'),(${a.account_id},'admin')`;
    const qid=await createQuestion(a.client,{title:`이미지 공개 경계 ${f.tag}`,body:"비공개 보호할 부모 본문",category:"academic"});
    const aid=await createAnswer(b.client,{question_id:qid,body:"보호할 과거 답변",answer_type:"official",source_description:"과거 출처"},{bytes:png,mimeType:"image/png"},evidenceStorage(f.env));
    const old=(await sql`select revision_id from qna_private.answers where answer_id=${aid}`)[0].revision_id;
    const current=await editAnswer(b.client,{question_id:qid,answer_id:aid,expected_revision_id:old,body:"보호할 현재 답변",answer_type:"official",source_description:"현재 출처"},{bytes:jpeg,mimeType:"image/jpeg"},evidenceStorage(f.env));
    const child=await createAnswer(a.client,{question_id:qid,body:"다른 하위 답변",answer_type:"official",source_description:"다른 출처"},{bytes:png,mimeType:"image/png"},evidenceStorage(f.env));
    await rpc(a.client,"set_qna_acceptance",{p_question_id:qid,p_answer_id:aid,p_expected_event_id:null});
    const paths=[`/qna/evidence/${aid}`,`/qna/evidence/${aid}?revision=${old}`,`/qna/evidence/${aid}?revision=${current}`], originals=[jpeg,png,jpeg];
    const preserved=await sql`select to_jsonb(r) value from qna_private.answer_revisions r where answer_id=any(${[aid,child]}::uuid[]) order by revision_id`;
    const read=async(path:string,status:number,bytes?:Uint8Array)=>{
      const r=await fetch(target.origin+path,{cache:"no-store"});assert.equal(r.status,status);
      assert.deepEqual(r.headers.get("cache-control")?.split(",").map(s=>s.trim()).sort(),["max-age=0","no-store","private"]);
      assert.equal(r.headers.get("pragma"),"no-cache");assert.equal(r.headers.get("expires"),"0");assert.equal(r.headers.get("x-content-type-options"),"nosniff");
      const body=new Uint8Array(await r.arrayBuffer());if(bytes)assert.equal(digest(body),digest(bytes));else assert.ok(![digest(png),digest(jpeg)].includes(digest(body)));
    };
    edge=await disposableEdge(25);const guest=await edge.context(),owner=await edge.context(),admin=await edge.context(),mod=await edge.context();
    await guest.navigate(target.origin+`/qna/${qid}`);
    for(const[ctx,user]of[[owner,b],[admin,a],[mod,m]]as const){await ctx.navigate(target.origin+"/login");await ctx.submit("login",{email:user.email,password:f.password,next:`/qna/${qid}`});await ctx.wait(`location.pathname===${JSON.stringify('/qna/'+qid)}`);}
    const browserRead=(ctx:typeof guest,path:string)=>ctx.evaluate(`(async()=>{const r=await fetch(${JSON.stringify(path)},{cache:'default'});const b=await r.arrayBuffer();return {status:r.status,size:b.byteLength,cache:r.headers.get('cache-control')};})()`);
    stage="warm new proxy current and historical responses";
    for(let i=0;i<paths.length;i++){await read(paths[i],200,originals[i]);const warm=await browserRead(guest,paths[i]);assert.equal(warm.status,200);assert.equal(warm.size,originals[i].length);assert.match(warm.cache,/no-store/);}
    assert.equal(await guest.evaluate("[...document.images].every(i=>!i.src.includes('/storage/')&&!i.src.includes('token='))"),true);
    stage="answer hide protects HTTP history and default Edge replay";
    let hidden=await hide("answer",aid);
    await sql`update auth_private.member_verifications set state='revoked',verified_cohort=null where account_id=${b.account_id}`;
    await sql`update auth_private.operational_restrictions set restricted=true where account_id=${b.account_id}`;
    for(const path of paths){await read(path,404);for(const ctx of[guest,owner,admin])assert.equal((await browserRead(ctx,path)).status,404);assert.equal((await browserRead(admin,path+(path.includes('?')?'&':'?')+'mode=moderator')).status,404);assert.equal((await browserRead(mod,path+(path.includes('?')?'&':'?')+'mode=moderator')).status,200);}
    for(const path of[`/qna/${qid}`,`/qna/${qid}/answers/${aid}/history`,`/qna/${qid}/answers/${aid}/revisions/${old}`]){const html=await(await fetch(target.origin+path)).text();assert.doesNotMatch(html,/보호할 과거 답변|보호할 현재 답변|공개하지 않는 검증 기록/);}
    await read(`/qna/evidence/${child}`,200,png);
    await moderate(hidden,"restore");for(let i=0;i<paths.length;i++)await read(paths[i],200,originals[i]);
    console.log("PASS actual HTTP/Edge: current/all historical proxies no-store; warmed default browser replay404 after hide for guest/revoked owner/admin; explicit moderator only; accepted/history/direct pages safe, sibling intact, restored bytes exact");
    stage="parent hide propagates to all child histories";
    hidden=await hide("question",qid);
    for(const path of[...paths,`/qna/evidence/${child}`]){await read(path,404);assert.equal((await browserRead(guest,path)).status,404);}
    const parent=await(await fetch(target.origin+`/qna/${qid}`)).text();assert.doesNotMatch(parent,/비공개 보호할 부모 본문|보호할 현재 답변|다른 하위 답변/);
    await sql`delete from auth_private.account_capabilities where account_id=${m.account_id} and capability='qna_moderator'`;
    assert.equal((await browserRead(mod,paths[1]+'&mode=moderator')).status,404);
    await sql`insert into auth_private.account_capabilities values(${m.account_id},'qna_moderator')`;
    await moderate(hidden,"restore");for(let i=0;i<paths.length;i++)await read(paths[i],200,originals[i]);await read(`/qna/evidence/${child}`,200,png);
    assert.deepEqual(await sql`select to_jsonb(r) value from qna_private.answer_revisions r where answer_id=any(${[aid,child]}::uuid[]) order by revision_id`,preserved);
    console.log("PASS actual HTTP/Edge: parent hide closes every child/current/history route; revoked moderator loses hidden access; restore preserves bytes/revision IDs; no controlled CDN exists in this isolated topology (hosted CDN NOT_RUN)");
  }finally{await edge?.close();await f.cleanup();}
}
run().catch((e:{name?:string;code?:string;stack?:string})=>{console.error(JSON.stringify({result:"FAIL media visibility HTTP",stage,errorClass:e.name,code:e.code,source:e.stack?.match(/evidence-visibility-http\.ts:\d+:\d+/)?.[0],sensitiveDetailsSuppressed:true}));process.exitCode=1;});
