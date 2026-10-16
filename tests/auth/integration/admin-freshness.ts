import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { freshAdminArgs } from '../admin-form-fixture';
import { sanctionFixture } from './sanction-fixture';
import { syntheticPng } from './proof-fixtures';

// Executor repair tests adapted from preserved independent F-01 scenarios.
// Raw attack calls bypass fresh-form helpers; this is not independent re-review.
const receipts:any[]=[];
function record(role:string,check:string,ok:boolean,observed:unknown){const r={role,check,result:ok?'PASS':'FAIL',observed};receipts.push(r);console.log(JSON.stringify(r));}
const caps=['verification_reviewer','notice_source_manager','qna_moderator','account_sanction_manager'];
async function matrix(cap:string){
 const f=await sanctionFixture(),{sql,manager,moderator,owner,rpc}=f;
 const proofPaths:string[]=[];let n=0;
 const grant=()=>sql`insert into auth_private.account_capabilities(account_id,capability) values(${manager.account_id},${cap})`;
 const revoke=()=>sql`delete from auth_private.account_capabilities where account_id=${manager.account_id} and capability=${cap}`;
 const restrict=(value:boolean)=>sql`update auth_private.operational_restrictions set restricted=${value} where account_id=${manager.account_id}`;
 const gate=cap==='verification_reviewer'?'reviewer_verifications':cap==='notice_source_manager'?'get_notice_default_sources':cap==='qna_moderator'?'get_qna_moderation_queue':'get_account_sanction_queue';
 const prepareRaw=async()=>{
  n++;
  if(cap==='verification_reviewer'){
   const p=await rpc(moderator.client,'create_my_verification',{p_eligibility:'current_student',p_mime_type:'image/png',p_byte_size:syntheticPng.length});proofPaths.push(p.object_name);
   assert.equal((await moderator.client.storage.from('verification-proofs').upload(p.object_name,syntheticPng,{contentType:'image/png'})).error,null);
   await rpc(moderator.client,'finalize_my_verification',{p_application_id:p.application_id});
   return {name:'decide_verification',args:{p_application_id:p.application_id,p_decision:'rejected',p_reason:'insufficient_evidence',p_cohort:null},proof:p.application_id};
  }
  if(cap==='notice_source_manager'){
   const p=await rpc(owner.client,'create_notice_source_request',{p_name:'reviewer source '+n,p_url:`https://example.invalid/review-${f.tag}-${n}`,p_reason:'synthetic private request'});
   return {name:'review_notice_source_request',args:{p_request_id:p.request_id,p_state:'rejected',p_public_reason:'reviewer test',p_source_id:null}};
  }
  if(cap==='qna_moderator'){
   const c=(await sql`select case_id,version,status from qna_private.report_cases where case_id=${f.caseId}`)[0];
   return {name:'moderate_qna_report',args:{p_case_id:c.case_id,p_expected_version:c.version,p_operation:c.status==='escalated'?'review':'escalate',p_safe_reason:'safe reviewer test',p_internal_reason:'private reviewer test',p_expected_visibility_version:null,p_hide_action_id:null}};
  }
  return {name:'manage_account_sanction',args:await f.input('warn')};
 };
 const prepare=async()=>{const p=await prepareRaw();return {...p,args:{...await freshAdminArgs(manager.client,p.name,p.args),...p.args}};};
 const apply=(p:any,client=manager.client)=>client.rpc(p.name,p.args);
 try{
  await sql`delete from auth_private.account_capabilities where account_id=${manager.account_id}`;await grant();
  const normal=await prepare();const authorized=await apply(normal);
  record(cap,'A current authorized mutation',authorized.error===null,{code:authorized.error?.code??null});
  assert.equal(authorized.error,null,'Valid control mutation must succeed');
  if(cap!=='account_sanction_manager'){
   const probeId=randomUUID();
   const legacy=cap==='verification_reviewer'?[['decide_verification',{p_application_id:probeId,p_decision:'rejected',p_reason:'ineligible',p_cohort:null}],['revoke_verification',{p_application_id:probeId,p_reason:'wrong_approval'}]]:cap==='notice_source_manager'?[['review_notice_source_request',{p_request_id:probeId,p_state:'rejected',p_public_reason:'synthetic',p_source_id:null}],['manage_notice_source',{p_source_id:'cse',p_display_name:'synthetic',p_public_url:null,p_description:'',p_category:'academic',p_state:'paused',p_reason:'synthetic'}],['set_notice_default_sources',{p_source_ids:[],p_reason:'synthetic'}]]:[['moderate_qna_report',{p_case_id:probeId,p_expected_version:probeId,p_operation:'review',p_safe_reason:null,p_internal_reason:null,p_expected_visibility_version:null,p_hide_action_id:null}],['finalize_qna_hide',{p_action_id:probeId,p_expected_version:probeId}],['review_qna_reconsideration',{p_request_id:probeId,p_expected_version:probeId,p_operation:'review',p_safe_reason:null,p_internal_reason:null}]];
   await sql`insert into auth_private.account_capabilities(account_id,capability) values(${moderator.account_id},${cap}) on conflict do nothing`;
   const foreign=(await sql`select c.grant_version,r.sanction_version from auth_private.account_capabilities c join auth_private.operational_restrictions r using(account_id) where c.account_id=${moderator.account_id} and c.capability=${cap}`)[0];
   for(const [name,args]of legacy as [string,Record<string,unknown>][]){
    const held:any={...normal.args};const authority={p_expected_grant_version:held.p_expected_grant_version,p_expected_restriction_version:held.p_expected_restriction_version};
    for(const [label,extra]of [['old signature',{}],['explicit null',{p_expected_grant_version:null,p_expected_restriction_version:null}],['forged grant',{...authority,p_expected_grant_version:randomUUID()}],['forged restriction',{...authority,p_expected_restriction_version:randomUUID()}],['swapped grant',{...authority,p_expected_grant_version:foreign.grant_version}],['swapped restriction',{...authority,p_expected_restriction_version:foreign.sanction_version}],['both foreign',{p_expected_grant_version:foreign.grant_version,p_expected_restriction_version:foreign.sanction_version}]] as [string,Record<string,unknown>][]){
     const r=await manager.client.rpc(name,{...args,...extra});record(cap,name+' '+label,r.error?.code==='40001',{code:r.error?.code});
    }
    const procs=await sql`select p.pronargs,p.prosecdef,p.proconfig,has_function_privilege('authenticated',p.oid,'EXECUTE') auth,has_function_privilege('anon',p.oid,'EXECUTE') anon,has_function_privilege('service_role',p.oid,'EXECUTE') service from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname=${name}`;
    record(cap,name+' one protected exposed overload / minimal grants',procs.length===1&&procs[0].prosecdef&&procs[0].auth&&!procs[0].anon&&!procs[0].service&&procs[0].pronargs===Object.keys(args).length+(cap==='qna_moderator'?2:3),{overloads:procs.length,arity:procs[0]?.pronargs});
   }
  }
  const saved=await prepare();
  const unauthorized=await apply(saved,owner.client),guest=await apply(saved,f.anon);
  record(cap,'B/J ordinary and guest direct RPC',!!unauthorized.error&&!!guest.error,{ordinary:unauthorized.error?.code,guest:guest.error?.code});
  const forged=await manager.client.rpc(saved.name,{...saved.args,p_capability:cap,p_actor_account_id:manager.account_id});
  record(cap,'I forged authority arguments',!!forged.error,{code:forged.error?.code});
  await restrict(true);
  const blocked=await apply(saved),queue=await manager.client.rpc(gate);
  record(cap,'C restricted privileged mutation/private read',blocked.error?.code==='42501'&&queue.error?.code==='42501',{mutation:blocked.error?.code,queue:queue.error?.code});
  if(saved.proof){const p=await manager.client.rpc('authorize_verification_proof',{p_application_id:saved.proof});record(cap,'C restricted verification proof',p.error?.code==='42501',{code:p.error?.code});}
  await restrict(false);
  const actorABA=await apply(saved);
  record(cap,'F/H pre-restriction request after restrict/lift ABA',!!actorABA.error,{code:actorABA.error?.code??null,mutationCommitted:actorABA.error===null});
  const freshActor=await apply({...saved,args:{...saved.args,...await freshAdminArgs(manager.client,saved.name,saved.args)}});
  if(cap!=='account_sanction_manager')record(cap,'F fresh form after restriction ABA',freshActor.error===null,{code:freshActor.error?.code??null});
  // Refresh after the negative probe so the next test starts with a valid form.
  const oldGrant=await prepare();const before=(await sql`select grant_version from auth_private.account_capabilities where account_id=${manager.account_id} and capability=${cap}`)[0].grant_version;
  await revoke();const removed=await apply(oldGrant),removedQueue=await manager.client.rpc(gate);
  record(cap,'D existing session immediately after revoke',removed.error?.code==='42501'&&removedQueue.error?.code==='42501',{mutation:removed.error?.code,queue:removedQueue.error?.code});
  await grant();const after=(await sql`select grant_version from auth_private.account_capabilities where account_id=${manager.account_id} and capability=${cap}`)[0].grant_version;
  assert.notEqual(before,after);
  const grantABA=await apply(oldGrant);
  record(cap,'E/H pre-revocation request after revoke/regrant ABA',!!grantABA.error,{code:grantABA.error?.code??null,grantRotated:before!==after,mutationCommitted:grantABA.error===null});
  if(cap!=='account_sanction_manager'){const freshGrant=await apply({...oldGrant,args:{...oldGrant.args,...await freshAdminArgs(manager.client,oldGrant.name,oldGrant.args)}});record(cap,'E fresh form after grant ABA',freshGrant.error===null,{code:freshGrant.error?.code??null});}
  const access=await manager.client.rpc(gate);record(cap,'A current private read after reauthorization',access.error===null,{code:access.error?.code??null});
  for(const transition of ['revoke','restrict']){
   let held!:()=>void,finish!:()=>void;const ready=new Promise<void>(r=>held=r),done=new Promise<void>(r=>finish=r);
   const changer=sql.begin(async tx=>{if(transition==='revoke')await tx`delete from auth_private.account_capabilities where account_id=${manager.account_id} and capability=${cap}`;else await tx`update auth_private.operational_restrictions set restricted=true where account_id=${manager.account_id}`;held();await done;});
   await ready;const pending=Promise.resolve(manager.client.rpc(gate));let waited=false;
   try{for(let i=0;i<120;i++){waited=(await sql`select exists(select 1 from pg_stat_activity where pid<>pg_backend_pid() and wait_event_type='Lock' and query like ${'%'+gate+'%'}) v`)[0].v;if(waited)break;await new Promise(r=>setTimeout(r,25));}}finally{finish();}
   await changer;const result=await pending;record(cap,'G '+transition+'-first concurrent private read',waited&&!!result.error,{observedPgLockWait:waited,code:result.error?.code??null});
   if(transition==='revoke')await grant();else await restrict(false);
  }
  // A withdrawal retains the JWT but invalidates the canonical account.
  await rpc(manager.client,'withdraw_my_account');const withdrawn=await manager.client.rpc(gate);
  record(cap,'J withdrawn holder private read with old session',!!withdrawn.error,{code:withdrawn.error?.code});
 }finally{
  if(proofPaths.length)assert.equal((await f.admin.storage.from('verification-proofs').remove(proofPaths)).error,null);
  const ids=f.users.map(u=>u.account_id);
  await sql`delete from auth_private.verification_proofs where application_id in(select application_id from auth_private.verification_applications where account_id=any(${ids}::uuid[]))`;
  await sql`delete from notice_private.source_audit where actor_id=any(${ids}::uuid[]) or subject in(select request_id::text from notice_private.source_requests where requester_id=any(${ids}::uuid[]))`;
  await sql`delete from notice_private.source_requests where requester_id=any(${ids}::uuid[])`;
  await f.cleanup();
 }
}
async function run(){for(const cap of caps){try{await matrix(cap)}catch(e:any){record(cap,'probe setup/execution',false,{code:e.code??null,message:e.message.replace(/postgres(?:ql)?:\/\/\S+|eyJ\S+/g,'[redacted]')})}}}
run().finally(()=>{writeFileSync('.recon/issue28-admin-freshness-rpc-'+Date.now()+'.json',JSON.stringify({head:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8',windowsHide:true}).trim(),receipts},null,2)+'\n',{flag:'wx'});process.exitCode=receipts.some(r=>r.result==='FAIL')?1:0});
