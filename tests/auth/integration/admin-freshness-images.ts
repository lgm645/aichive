// Executor replay of the preserved independent image-authority probe.
import {execFileSync} from 'node:child_process';
import {freshAdminArgs} from '../admin-form-fixture';
import assert from 'node:assert/strict';
import { randomUUID,createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { sanctionFixture } from './sanction-fixture';
import { png,jpeg } from '../../qna/integration/fixture';
import { createAnswer } from '../../../src/qna/write';
import { editAnswer } from '../../../src/qna/revisions';
import { evidenceStorage } from '../../../src/platform/qna/evidence-storage';
const receipts:any[]=[];
function record(check:string,ok:boolean,observed:any){const r={check,result:ok?'PASS':'FAIL',observed};receipts.push(r);console.log(JSON.stringify(r));}
const delay=(ms:number)=>new Promise(r=>setTimeout(r,ms));
async function run(){
 const f=await sanctionFixture(),{sql,owner,peer,moderator,manager,rpc:originalRpc,target}=f;
 const rpc=async(client:typeof owner.client,name:string,args:Record<string,unknown>)=>originalRpc(client,name,{...await freshAdminArgs(client,name,args),...args});
 const worker=randomUUID(),permits:string[]=[];
 let unhold:(()=>void)|undefined,storageJob:Promise<any>|undefined;
 const jar=()=>{const cookies=new Map<string,string>();return {request:async(path:string,body?:URLSearchParams)=>{const r=await fetch(target.origin+path,{method:body?'POST':'GET',body,redirect:'manual',signal:AbortSignal.timeout(20000),headers:{Cookie:[...cookies].map(([k,v])=>k+'='+v).join('; '),...(body?{Origin:target.origin}:{})}});for(const raw of r.headers.getSetCookie()){const p=raw.split(';',1)[0],i=p.indexOf('=');cookies.set(p.slice(0,i),p.slice(i+1));}return r;}};};
 const mod=jar(),other=jar();
 try{
  for(const[c,u]of [[mod,moderator],[other,manager]]as const)assert.equal((await c.request('/auth/actions',new URLSearchParams({operation:'login',email:u.email,password:f.password,next:'/account/profile'}))).status,303);
  const answer=await createAnswer(peer.client,{question_id:f.question,body:'private history alpha',answer_type:'official',source_description:'synthetic'}, {bytes:png,mimeType:'image/png'},evidenceStorage(f.env));
  const old=(await sql`select revision_id from qna_private.answers where answer_id=${answer}`)[0].revision_id;
  await editAnswer(peer.client,{question_id:f.question,answer_id:answer,expected_revision_id:old,body:'private history beta',answer_type:'official',source_description:'synthetic'}, {bytes:jpeg,mimeType:'image/jpeg'},evidenceStorage(f.env));
  const snapshots=await sql`select to_jsonb(r) value from qna_private.answer_revisions r where answer_id=${answer} order by revision_id`;
  const receipt=await rpc(owner.client,'submit_qna_report',{p_target_kind:'answer',p_context_kind:'answer',p_context_id:answer,p_reason_code:'privacy',p_explanation:'reviewer confidential report'});
  const c=(await sql`select case_id,version from qna_private.report_cases where receipt_id=${receipt.receipt_id}`)[0];
  const reviewed=await rpc(moderator.client,'moderate_qna_report',{p_case_id:c.case_id,p_expected_version:c.version,p_operation:'review',p_safe_reason:null,p_internal_reason:'private moderator note',p_expected_visibility_version:null,p_hide_action_id:null});
  const detail=await rpc(moderator.client,'get_qna_moderation_case',{p_case_id:c.case_id});
  const hidden=await rpc(moderator.client,'moderate_qna_report',{p_case_id:c.case_id,p_expected_version:reviewed.version,p_operation:'hide',p_safe_reason:'owner safe reason',p_internal_reason:'private moderator note',p_expected_visibility_version:detail.target_visibility_version,p_hide_action_id:null});assert.equal(hidden.completion,'complete');
  const paths=[`/qna/evidence/${answer}?mode=moderator`,`/qna/evidence/${answer}?mode=moderator&revision=${old}`];
  const read=async(client:typeof mod,path:string)=>{const r=await client.request(path),bytes=new Uint8Array(await r.arrayBuffer());return {status:r.status,size:bytes.length,cache:r.headers.get('cache-control'),sha:createHash('sha256').update(bytes).digest('hex')};};
  const hashes=[jpeg,png].map(v=>createHash('sha256').update(v).digest('hex'));
  for(let i=0;i<paths.length;i++){const good=await read(mod,paths[i]),cross=await read(other,paths[i]);record('hidden '+i+' authorized bytes and unrelated capability denial',good.status===200&&good.sha===hashes[i]&&cross.status===404,{authorized:good.status,other:cross.status,cache:good.cache});}
  const admission=await rpc(f.admin,'begin_qna_evidence_delivery',{p_answer_id:answer,p_revision_id:old,p_auth_user_id:moderator.id,p_mode:'moderator',p_worker_id:worker});permits.push(admission.permit_id);
  await sql`update auth_private.operational_restrictions set restricted=true where account_id=${moderator.account_id}`;
  for(let i=0;i<paths.length;i++){const r=await read(mod,paths[i]);record('restricted qna_moderator hidden '+i+' HTTP',r.status===404&&!hashes.includes(r.sha),{status:r.status,bytes:r.size,cache:r.cache});}
  const revokedPermit=await f.admin.rpc('revalidate_qna_evidence_delivery',{p_permit_id:admission.permit_id,p_worker_id:worker});record('restricted moderator already admitted permit revalidation',revokedPermit.error?.code==='42501',{code:revokedPermit.error?.code});
  await rpc(f.admin,'finish_qna_evidence_delivery',{p_permit_id:admission.permit_id,p_worker_id:worker});permits.splice(0);
  await sql`update auth_private.operational_restrictions set restricted=false where account_id=${moderator.account_id}`;
  await sql`delete from auth_private.account_capabilities where account_id=${moderator.account_id} and capability='qna_moderator'`;
  for(let i=0;i<paths.length;i++){const r=await read(mod,paths[i]);record('revoked moderator hidden '+i+' old HTTP session',r.status===404,{status:r.status});}
  await sql`insert into auth_private.account_capabilities(account_id,capability) values(${moderator.account_id},'qna_moderator')`;
  // Pause real Storage fetch after admission; restrict before handoff/bytes.
  let ready!:()=>void;const held=new Promise<void>(r=>ready=r),finish=new Promise<void>(r=>unhold=r);
  storageJob=sql.begin(async tx=>{await tx.unsafe('lock table storage.objects in access exclusive mode');ready();await finish;});await held;
  const pending=mod.request(paths[0]);let observed=false;
  for(let i=0;i<250;i++){observed=(await sql`select exists(select 1 from qna_private.evidence_serving_permits where answer_id=${answer} and finished_at is null) and exists(select 1 from pg_locks where relation='storage.objects'::regclass and not granted) v`)[0].v;if(observed)break;await delay(30);}assert.equal(observed,true,'Actual admitted HTTP fetch blocked on Storage');
  await sql`update auth_private.operational_restrictions set restricted=true where account_id=${moderator.account_id}`;
  unhold!();await storageJob;unhold=undefined;
  const denied=await pending,body=new Uint8Array(await denied.arrayBuffer());
  record('real HTTP post-fetch restriction race',denied.status===404&&!hashes.includes(createHash('sha256').update(body).digest('hex')),{storageLockWaitObserved:observed,status:denied.status,bytes:body.length});
  assert.deepEqual(await sql`select to_jsonb(r) value from qna_private.answer_revisions r where answer_id=${answer} order by revision_id`,snapshots);
  record('immutable current/historical evidence snapshots',true,{versions:snapshots.length});
  for(let i=0;i<100;i++){if((await sql`select count(*)::int n from qna_private.evidence_serving_permits where answer_id=${answer} and finished_at is null`)[0].n===0)break;await delay(30);}
 }finally{unhold?.();await storageJob;for(const id of permits)await f.admin.rpc('finish_qna_evidence_delivery',{p_permit_id:id,p_worker_id:worker});await f.cleanup();}
}
run().catch(e=>{record('probe execution',false,{code:e.code,message:e.message})}).finally(()=>{writeFileSync('.recon/issue28-admin-freshness-images-'+Date.now()+'.json',JSON.stringify({head:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8',windowsHide:true}).trim(),receipts},null,2)+'\n',{flag:'wx'});process.exitCode=receipts.some(r=>r.result==='FAIL')?1:0});
