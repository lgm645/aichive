import { freshAdminSQL } from "./admin-form-fixture";
import assert from 'node:assert/strict';
import test from 'node:test';
import {databaseFixture,userA,userB} from './database-fixture';
import {maintainVerification,type ProofCleanup} from '../../src/auth/verification-maintenance';

async function ready(){
  const f=await databaseFixture();
  for(const u of [userA,userB]) await f.asUser(u,tx=>tx.query('select public.ensure_my_account()'));
  await f.db.query("insert into auth_private.account_capabilities select account_id,'verification_reviewer' from auth_private.accounts where auth_user_id=$1",[userB]);
  async function application(){
    const a=(await f.asUser(userA,tx=>tx.query<{v:{application_id:string;object_name:string}}>("select public.create_my_verification('current_student','image/png',8) v"))).rows[0].v;
    await f.db.query("insert into storage.objects(bucket_id,name,metadata) values('verification-proofs',$1,'{\"mimetype\":\"image/png\",\"size\":8}')",[a.object_name]);
    await f.asUser(userA,tx=>tx.query('select public.finalize_my_verification($1)',[a.application_id])); return a;
  }
  return {...f,application};
}

test('Pending withdrawal targets immediate deletion, denies further review and retains retry/stable archive identity',async()=>{
  const f=await ready();try{
    const a=await f.application();
    await f.asUser(userA,tx=>tx.query("select public.set_my_nickname('Retained')"));
    await f.db.query("update auth_private.archive_identity set public_attribution='retained' where account_id=(select account_id from auth_private.accounts where auth_user_id=$1)",[userA]);
    const saved=(await f.asUser(userB,tx=>tx.query<{v:any}>("select public.reviewer_verifications($1)->0->'management' v",[a.application_id]))).rows[0].v;
    await f.asUser(userA,tx=>tx.query('select public.withdraw_my_account()'));
    await assert.rejects(f.asUser(userB,tx=>tx.query("select public.decide_verification($1,'approved','eligible',26,$2,$3,$4)",[a.application_id,saved.grant_version,saved.restriction_version,saved.resource_version])),/unavailable/);
    assert.equal((await f.db.query<{due:boolean}>('select delete_by<=clock_timestamp() due from auth_private.verification_proofs')).rows[0].due,true);
    assert.equal((await f.db.query<{state:string}>('select state from auth_private.verification_applications')).rows[0].state,'applicant-cancelled');
    assert.equal((await f.db.query<{nickname:string}>('select nickname from public.account_profiles')).rows[0].nickname,'Retained');
    assert.equal((await f.db.query('select * from auth_private.archive_identity')).rows.length,2);
  }finally{await f.db.close();}
});

test('Decided withdrawal keeps seven-day deadline; reviewer revoke preserves account/restriction/public attribution and denies reapply',async()=>{
  for(const decision of ['approved','rejected']){
    const f=await ready();try{
      const a=await f.application();
      await f.asUser(userB,tx=>tx.query(freshAdminSQL('select public.decide_verification($1,$2,$3,$4)'),[a.application_id,decision,decision==='approved'?'eligible':'insufficient_evidence',decision==='approved'?26:null]));
      const before=(await f.db.query('select delete_by from auth_private.verification_proofs')).rows;
      if(decision==='approved'){
        await f.asUser(userB,tx=>tx.query(freshAdminSQL("select public.revoke_verification($1,'wrong_approval')"),[a.application_id]));
        assert.equal((await f.db.query<{lifecycle:string}>('select lifecycle from auth_private.accounts where auth_user_id=$1',[userA])).rows[0].lifecycle,'active');
        assert.equal((await f.db.query<{restricted:boolean}>('select restricted from auth_private.operational_restrictions limit 1')).rows[0].restricted,false);
        await assert.rejects(f.asUser(userA,tx=>tx.query("select public.create_my_verification('current_student','image/png',8)")),/Unverified/);
      }
      await f.asUser(userA,tx=>tx.query('select public.withdraw_my_account()'));
      assert.deepEqual((await f.db.query('select delete_by from auth_private.verification_proofs')).rows,before);
    }finally{await f.db.close();}
  }
});

test('Fair cleanup fences stale claims, retries absent objects and failed old jobs do not starve job 101',async()=>{
  const f=await ready();try{
    const account=(await f.db.query<{account_id:string}>('select account_id from auth_private.accounts where auth_user_id=$1',[userA])).rows[0].account_id;
    await f.db.query("insert into auth_private.verification_applications(account_id,eligibility,state) select $1,'current_student','expired' from generate_series(1,101)",[account]);
    await f.db.exec("insert into auth_private.verification_proofs(application_id,mime_type,byte_size,delete_by) select application_id,'image/png',8,clock_timestamp()-interval '1 second' from auth_private.verification_applications");
    const port={
      expire:async()=>0,
      claim:async()=>(await f.db.query<ProofCleanup>('select * from public.claim_verification_proof_cleanups()')).rows,
      remove:async()=>{throw Error('synthetic timeout');},
      finish:async(j:ProofCleanup,s:boolean)=>(await f.db.query<{ok:boolean}>('select public.finish_verification_proof_cleanup($1,$2,$3) ok',[j.proof_id,j.claim_token,s])).rows[0].ok,
      purge:async()=>0,
    };
    const first=await maintainVerification(port);assert.equal(first.retry,100);
    const second=await maintainVerification({...port,remove:async()=>{}});assert.equal(second.completed,1);
    await f.db.exec("update auth_private.verification_proofs set next_attempt_at=clock_timestamp()-interval '1 second' where cleanup_state='retry'");
    const old=(await port.claim())[0];
    await f.db.exec("update auth_private.verification_proofs set lease_expires_at=clock_timestamp()-interval '1 second' where cleanup_state='claimed'");
    const newer=(await port.claim()).find(j=>j.proof_id===old.proof_id)!;
    assert.notEqual(newer.claim_token,old.claim_token);assert.equal(await port.finish(old,true),false);
    assert.equal(await port.finish(newer,true),true);assert.equal(await port.finish(newer,true),false);
    await assert.rejects(f.asUser(userA,tx=>tx.query('select public.claim_verification_proof_cleanups()')),/permission denied/);
  }finally{await f.db.close();}
});

test('At 90 days withdrawn applicant/reviewer audit unlinks even failed raw deletion, while archive identity survives',async()=>{
  const f=await ready();try{
    const a=await f.application();
    await f.asUser(userB,tx=>tx.query(freshAdminSQL("select public.decide_verification($1,'approved','eligible',26)"),[a.application_id]));
    await f.asUser(userB,tx=>tx.query('select public.withdraw_my_account()'));
    await f.db.query("update auth_private.accounts set withdrawn_at=now()-interval '91 days' where auth_user_id=$1",[userB]);
    await f.db.exec('select public.purge_withdrawn_verification_history()');
    assert.equal((await f.db.query<{reviewer_account_id:string|null}>('select reviewer_account_id from auth_private.verification_applications')).rows[0].reviewer_account_id,null);
    await f.asUser(userA,tx=>tx.query('select public.withdraw_my_account()'));
    await f.db.query("update auth_private.accounts set withdrawn_at=now()-interval '91 days' where auth_user_id=$1",[userA]);
    await f.db.exec('select public.purge_withdrawn_verification_history()');
    assert.equal((await f.db.query('select * from auth_private.verification_applications')).rows.length,0);
    assert.equal((await f.db.query('select * from auth_private.verification_events')).rows.length,0);
    assert.equal((await f.db.query<{application_id:string|null}>('select application_id from auth_private.verification_proofs')).rows[0].application_id,null);
    assert.equal((await f.db.query('select * from auth_private.accounts')).rows.length,2);
    assert.equal((await f.db.query('select * from auth_private.archive_identity')).rows.length,2);
    assert.equal((await f.db.query<{n:number}>('select public.purge_withdrawn_verification_history() n')).rows[0].n,0);
  }finally{await f.db.close();}
});
