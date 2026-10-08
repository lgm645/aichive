import assert from 'node:assert/strict';
import test from 'node:test';
import { databaseFixture,userA,userB,unconfirmed } from './database-fixture';
import { applicantDTO } from '../../src/auth/verification';

test('Applicant create/status/cancel/reapply denies wrong/guest/withdrawn/verified/revoked identities and client privilege fields',async()=>{
  const f=await databaseFixture();
  try{
    for(const u of [userA,userB]) await f.asUser(u,tx=>tx.query('select public.ensure_my_account()'));
    const create=(u:string|null)=>f.asUser(u,tx=>tx.query<{v:{application_id:string;object_name:string}}>("select public.create_my_verification('incoming_student','image/png',8) v"));
    for(const u of [null,unconfirmed]) await assert.rejects(create(u),/permission denied|Active identity/);
    const a=(await create(userA)).rows[0].v;
    await assert.rejects(create(userA),/duplicate key/);
    await assert.rejects(f.asUser(userB,tx=>tx.query('select public.cancel_my_verification($1)',[a.application_id])),/Pending owned/);
    const rows=(await f.asUser(userA,tx=>tx.query<{v:unknown[]}>('select public.my_verification_applications() v'))).rows[0].v;
    assert.equal(rows.length,1); const dto=applicantDTO({...rows[0] as object,object_name:'secret',signed_url:'secret',email:'secret',reviewer_account_id:'secret'});
    assert.deepEqual(Object.keys(dto).sort(),['application_id','eligibility','state','submitted_at','expires_at','decided_at','reason','proof_uploaded'].sort());
    assert.deepEqual((await f.asUser(userB,tx=>tx.query<{v:unknown[]}>('select public.my_verification_applications() v'))).rows[0].v,[]);
    await f.asUser(userA,tx=>tx.query('select public.cancel_my_verification($1)',[a.application_id]));
    const deadline=(await f.db.query<{due:boolean}>('select delete_by<=clock_timestamp() due from auth_private.verification_proofs where application_id=$1',[a.application_id])).rows[0].due;
    assert.equal(deadline,true); await create(userA);
    for(const state of ['verified','revoked']){
      await f.db.query('update auth_private.member_verifications set state=$1 where account_id=(select account_id from auth_private.accounts where auth_user_id=$2)',[state,userB]);
      await assert.rejects(create(userB),/Unverified/);
    }
    await f.asUser(userB,tx=>tx.query('select public.withdraw_my_account()')); await assert.rejects(create(userB),/Active identity/);
    await assert.rejects(f.asUser(userA,tx=>tx.query("update auth_private.member_verifications set state='verified'")),/permission denied/);
  }finally{await f.db.close();}
});

test('Scheduled 30-day expiry is deterministic, idempotent, enqueues deletion and permits new proof',async()=>{
  const f=await databaseFixture();
  try{
    await f.asUser(userA,tx=>tx.query('select public.ensure_my_account()'));
    const id=(await f.db.query<{account_id:string}>('select account_id from auth_private.accounts')).rows[0].account_id;
    const a=(await f.db.query<{application_id:string}>("insert into auth_private.verification_applications(account_id,eligibility,submitted_at,expires_at) values($1,'current_student',now()-interval '30 days',now()) returning application_id",[id])).rows[0].application_id;
    await f.db.query("insert into auth_private.verification_proofs(application_id,mime_type,byte_size,delete_by) select application_id,'application/pdf',8,expires_at from auth_private.verification_applications where application_id=$1",[a]);
    await assert.rejects(f.asUser(userA,tx=>tx.query('select public.expire_verification_applications()')),/permission denied/);
    assert.equal((await f.db.query<{n:number}>('select public.expire_verification_applications() n')).rows[0].n,1);
    assert.equal((await f.db.query<{n:number}>('select public.expire_verification_applications() n')).rows[0].n,0);
    assert.equal((await f.db.query<{state:string}>('select state from auth_private.verification_applications')).rows[0].state,'expired');
    assert.equal((await f.db.query<{ok:boolean}>('select p.delete_by<=a.expires_at ok from auth_private.verification_proofs p join auth_private.verification_applications a using(application_id)')).rows[0].ok,true);
    await assert.rejects(f.db.query("update auth_private.verification_proofs set delete_by=now()+interval '1 day' where application_id=$1",[a]),/cannot be extended/);
    assert.equal((await f.db.query<{state:string}>('select state from auth_private.member_verifications')).rows[0].state,'unverified');
    await f.asUser(userA,tx=>tx.query("select public.create_my_verification('current_student','image/png',10)"));
  }finally{await f.db.close();}
});
