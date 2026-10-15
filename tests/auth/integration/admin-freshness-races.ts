import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {sanctionFixture} from './sanction-fixture';
import {syntheticPng} from './proof-fixtures';
import {freshAdminArgs} from '../admin-form-fixture';

const receipts:any[]=[];
const pass=(cap:string,check:string)=>{receipts.push({cap,check,result:'PASS'});console.log('PASS actual044 concurrency: '+cap+' '+check);};
function latch(){let release!:()=>void;const promise=new Promise<void>(r=>release=r);return {promise,release};}
async function runRole(cap:string){
  const f=await sanctionFixture(),{sql,manager,moderator,peer,owner,rpc}=f,proofs:string[]=[],releases:(()=>void)[]=[];let sequence=0;const ownedAuditIds:string[]=[];
  const grant=()=>sql`insert into auth_private.account_capabilities(account_id,capability) values(${manager.account_id},${cap})`;
  const capture=async(name:string,args:Record<string,unknown>,client=manager.client)=>({name,args:{...args,...await freshAdminArgs(client,name,args)}});
  const prepare=async()=>{
    sequence++;
    if(cap==='verification_reviewer'){
      const a=await rpc(moderator.client,'create_my_verification',{p_eligibility:'current_student',p_mime_type:'image/png',p_byte_size:syntheticPng.length});proofs.push(a.object_name);
      assert.equal((await moderator.client.storage.from('verification-proofs').upload(a.object_name,syntheticPng,{contentType:'image/png'})).error,null);
      await rpc(moderator.client,'finalize_my_verification',{p_application_id:a.application_id});
      return capture('decide_verification',{p_application_id:a.application_id,p_decision:'rejected',p_reason:'insufficient_evidence',p_cohort:null});
    }
    if(cap==='notice_source_manager'){
      // This matrix tests authorization, not the separately covered request quota.
      await sql`delete from notice_private.write_windows where account_id=${owner.account_id} and operation='request'`;
      const a=await rpc(owner.client,'create_notice_source_request',{p_name:'실제 동시성 검증',p_url:`https://example.invalid/race-${f.tag}-${sequence}`,p_reason:'합성 요청'});
      return capture('review_notice_source_request',{p_request_id:a.request_id,p_state:'rejected',p_public_reason:'합성 안전 사유',p_source_id:null});
    }
    const c=(await sql`select * from qna_private.report_cases where case_id=${f.caseId}`)[0];
    return capture('moderate_qna_report',{p_case_id:c.case_id,p_expected_version:c.version,p_operation:c.status==='escalated'?'review':'escalate',p_safe_reason:'합성 사유',p_internal_reason:null,p_expected_visibility_version:null,p_hide_action_id:null});
  };
  const wait=async(fragment:string)=>{for(let i=0;i<160;i++){if((await sql`select exists(select 1 from pg_stat_activity where pid<>pg_backend_pid() and wait_event_type='Lock' and query like ${'%'+fragment+'%'}) yes`)[0].yes)return;await new Promise(r=>setTimeout(r,20));}assert.fail('Actual PostgreSQL row-lock wait not observed: '+fragment);};
  const invokeSQL=async(tx:any,p:{name:string;args:Record<string,unknown>})=>{
    assert.match(p.name,/^[a-z_]+$/);const keys=Object.keys(p.args);for(const k of keys)assert.match(k,/^p_[a-z_]+$/);
    await tx.unsafe('set local role authenticated');await tx`select set_config('request.jwt.claim.sub',${manager.id},true)`;
    return tx.unsafe(`select public.${p.name}(${keys.map((k,i)=>`${k}=>$${i+1}`).join(',')}) value`,keys.map(k=>p.args[k]));
  };
  const change=async(tx:any,kind:string)=>kind==='revoke'?tx`delete from auth_private.account_capabilities where account_id=${manager.account_id} and capability=${cap}`:tx`update auth_private.operational_restrictions set restricted=true where account_id=${manager.account_id}`;
  const restore=async(kind:string)=>kind==='revoke'?grant():sql`update auth_private.operational_restrictions set restricted=false where account_id=${manager.account_id}`;
  // Notice withdrawal intentionally unlinks the actor; retained audit row count
  // is the mutation oracle, not the anonymized actor_id column.
  const fingerprint=async()=>JSON.stringify(await sql`select (select count(*) from auth_private.verification_events where actor_account_id=${manager.account_id}) v,(select count(*) from notice_private.source_audit) n,(select count(*) from qna_private.moderation_events where actor_account_id=${manager.account_id}) q`);
  try{
    await sql`delete from auth_private.account_capabilities where account_id=${manager.account_id}`;await grant();
    for(const kind of ['revoke','restrict'])for(const order of ['authority-first','mutation-first']){
      const p=await prepare(),before=await fingerprint(),ready=latch(),release=latch();releases.push(release.release);
      if(order==='authority-first'){
        const holder=sql.begin(async tx=>{await change(tx,kind);ready.release();await release.promise;});await Promise.race([ready.promise,holder]);
        const pending=Promise.resolve(manager.client.rpc(p.name,p.args));try{await wait(p.name);}finally{release.release();}await holder;
        assert.equal((await pending).error?.code,'42501');assert.equal(await fingerprint(),before,'Denied race must append no audit');
        await restore(kind);assert.equal((await manager.client.rpc(p.name,p.args)).error?.code,'40001');
        assert.equal((await manager.client.rpc(p.name,{...p.args,...await freshAdminArgs(manager.client,p.name,p.args)})).error,null);
      }else{
        const holder=sql.begin(async tx=>{await invokeSQL(tx,p);ready.release();await release.promise;});await Promise.race([ready.promise,holder]);
        const pending=Promise.resolve(change(sql,kind));try{await wait(kind==='revoke'?'delete from auth_private.account_capabilities':'update auth_private.operational_restrictions');}finally{release.release();}await holder;await pending;
        assert.notEqual(await fingerprint(),before);await restore(kind);assert.equal((await manager.client.rpc(p.name,p.args)).error?.code,'40001');
      }
      pass(cap,kind+' / '+order+' observed lock wait, correct linearization, old token denied');
    }
    // Same resource, distinct currently authorized actors and distinct grant tokens.
    await sql`insert into auth_private.account_capabilities(account_id,capability) values(${peer.account_id},${cap}) on conflict do nothing`;
    const p=await prepare(),second={...p.args,...await freshAdminArgs(peer.client,p.name,p.args)};
    const results=await Promise.all([manager.client.rpc(p.name,p.args),peer.client.rpc(p.name,second)]);
    assert.equal(results.filter(r=>!r.error).length,1);assert.equal(results.find(r=>r.error)?.error?.code,'40001');pass(cap,'two administrators / same resource / one action and one conflict');

    if(cap==='notice_source_manager'){
      const original=(await sql`select * from notice_sources where source_id='cse'`)[0],defaults=(await sql`select source_id from notice_private.default_sources order by source_id`).map(r=>r.source_id);
      const args={p_source_id:'cse',p_display_name:original.display_name,p_public_url:original.public_url,p_description:original.description,p_category:original.category,p_state:'paused',p_reason:'합성 자원 버전'};
      const saved=await capture('manage_notice_source',args),other={...args,...await freshAdminArgs(peer.client,'manage_notice_source',args)};
      assert.equal((await manager.client.rpc(saved.name,saved.args)).error,null);
      assert.equal((await peer.client.rpc(saved.name,other)).error?.code,'40001');
      assert.equal((await manager.client.rpc(saved.name,{...args,p_state:original.state,...await freshAdminArgs(manager.client,saved.name,args)})).error,null);
      const d=await capture('set_notice_default_sources',{p_source_ids:[],p_reason:'합성 기본 구독 버전'}),old={...d.args,...await freshAdminArgs(peer.client,d.name)};
      assert.equal((await manager.client.rpc(d.name,d.args)).error,null);assert.equal((await peer.client.rpc(d.name,old)).error?.code,'40001');
      assert.equal((await manager.client.rpc(d.name,{p_source_ids:defaults,p_reason:'합성 복구',...await freshAdminArgs(manager.client,d.name)})).error,null);
      assert.deepEqual((await sql`select * from notice_sources where source_id='cse'`).map(r=>r),[original]);pass(cap,'source metadata and default selection stale overwrite denied; original metadata restored');
    }
    // Withdrawal first, existing JWT and a saved mutation wait on the canonical actor.
    const last=await prepare(),before=await fingerprint(),ready=latch(),release=latch();releases.push(release.release);
    ownedAuditIds.push(...(await sql`select audit_id::text id from notice_private.source_audit where actor_id=any(${f.users.map(u=>u.account_id)}::uuid[])`).map(r=>r.id));
    const withdraw=sql.begin(async tx=>{await tx.unsafe('set local role authenticated');await tx`select set_config('request.jwt.claim.sub',${manager.id},true)`;await tx`select public.withdraw_my_account()`;ready.release();await release.promise;});
    await Promise.race([ready.promise,withdraw]);const pending=Promise.resolve(manager.client.rpc(last.name,last.args));try{await wait(last.name);}finally{release.release();}await withdraw;
    assert.equal((await pending).error?.code,'42501');assert.equal(await fingerprint(),before);pass(cap,'withdrawal-first / saved JWT mutation waits then denies with no audit');
  }finally{
    for(const release of releases)release();const ids=f.users.map(u=>u.account_id);
    if(proofs.length)assert.equal((await f.admin.storage.from('verification-proofs').remove(proofs)).error,null);
    await sql`delete from auth_private.verification_proofs where application_id in(select application_id from auth_private.verification_applications where account_id=any(${ids}::uuid[]))`;
    await sql`delete from notice_private.source_audit where actor_id=any(${ids}::uuid[]) or audit_id=any(${ownedAuditIds}::bigint[])`;
    await sql`delete from notice_private.source_requests where requester_id=any(${ids}::uuid[])`;
    await f.cleanup();
  }
}
async function run(){for(const cap of ['verification_reviewer','notice_source_manager','qna_moderator'])await runRole(cap);}
run().catch((e:any)=>{receipts.push({result:'FAIL',code:e.code,message:e.message.replace(/postgres(?:ql)?:\/\/\S+|eyJ\S+/g,'[redacted]')});console.error(receipts.at(-1));process.exitCode=1;}).finally(()=>writeFileSync('.recon/issue28-admin-freshness-races-'+Date.now()+'.json',JSON.stringify({head:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8',windowsHide:true}).trim(),receipts},null,2)+'\n',{flag:'wx'}));
