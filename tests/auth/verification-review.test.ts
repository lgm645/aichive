import { freshAdminSQL } from "./admin-form-fixture";
import assert from 'node:assert/strict';
import test from 'node:test';
import {databaseFixture,userA,userB} from './database-fixture';

test('Only explicit reviewer can decide; approval is atomic with member state/deadline and terminal decisions cannot repeat',async()=>{
  const f=await databaseFixture();
  try{
    for(const u of [userA,userB]) await f.asUser(u,tx=>tx.query('select public.ensure_my_account()'));
    await f.db.query("insert into auth_private.account_capabilities select account_id,'admin' from auth_private.accounts where auth_user_id=$1",[userB]);
    const a=(await f.asUser(userA,tx=>tx.query<{v:{application_id:string;object_name:string}}>("select public.create_my_verification('incoming_student','image/png',8) v"))).rows[0].v;
    await f.db.query("insert into storage.objects(bucket_id,name,metadata) values('verification-proofs',$1,'{\"mimetype\":\"image/png\",\"size\":8}')",[a.object_name]);
    await f.asUser(userA,tx=>tx.query('select public.finalize_my_verification($1)',[a.application_id]));
    const decide=(u:string,d:string,r:string,c:number|null)=>f.asUser(u,tx=>tx.query(freshAdminSQL('select public.decide_verification($1,$2,$3,$4)'),[a.application_id,d,r,c]));
    for(const u of [userA,userB]){await assert.rejects(decide(u,'approved','eligible',26),/Reviewer/);await assert.rejects(f.asUser(u,tx=>tx.query('select public.reviewer_verifications()')),/Reviewer/);}
    await f.db.query("insert into auth_private.account_capabilities select account_id,'verification_reviewer' from auth_private.accounts where auth_user_id=$1",[userB]);
    assert.equal((await f.asUser(userB,tx=>tx.query<{v:unknown[]}>('select public.reviewer_verifications() v'))).rows[0].v.length,1);
    await assert.rejects(decide(userB,'approved','eligible',null),/Invalid decision/);
    await decide(userB,'approved','eligible',26);
    const row=(await f.db.query<{state:string;days:number}>("select v.state,extract(epoch from(p.delete_by-a.decided_at))/86400 days from auth_private.verification_applications a join auth_private.member_verifications v using(account_id) join auth_private.verification_proofs p using(application_id) where a.application_id=$1",[a.application_id])).rows[0];
    assert.equal(row.state,'verified');assert.equal(Number(row.days),7);
    await assert.rejects(decide(userB,'rejected','ineligible',null),/Already decided/);
    await assert.rejects(f.db.query("update auth_private.verification_applications set reason='ineligible' where application_id=$1",[a.application_id]),/Immutable/);
    assert.equal((await f.db.query("select * from auth_private.verification_events where transition in ('approved','rejected')")).rows.length,1);
  }finally{await f.db.close();}
});

test('Rejection publishes minimal notice, preserves member/restriction and permits fresh proof',async()=>{
  const f=await databaseFixture();
  try{
    for(const u of [userA,userB]) await f.asUser(u,tx=>tx.query('select public.ensure_my_account()'));
    await f.db.query("insert into auth_private.account_capabilities select account_id,'verification_reviewer' from auth_private.accounts where auth_user_id=$1",[userB]);
    await f.db.exec('update auth_private.operational_restrictions set restricted=true');
    const a=(await f.asUser(userA,tx=>tx.query<{v:{application_id:string;object_name:string}}>("select public.create_my_verification('current_student','application/pdf',8) v"))).rows[0].v;
    await f.db.query("insert into storage.objects(bucket_id,name,metadata) values('verification-proofs',$1,'{\"mimetype\":\"application/pdf\",\"size\":8}')",[a.object_name]);
    await f.asUser(userA,tx=>tx.query('select public.finalize_my_verification($1)',[a.application_id]));
    await assert.rejects(f.asUser(userB,tx=>tx.query(freshAdminSQL("select public.decide_verification($1,'rejected','insufficient_evidence',null)"),[a.application_id])),/Reviewer/);
    await f.db.query('update auth_private.operational_restrictions set restricted=false where account_id=(select account_id from auth_private.accounts where auth_user_id=$1)',[userB]);
    await f.asUser(userB,tx=>tx.query(freshAdminSQL("select public.decide_verification($1,'rejected','insufficient_evidence',null)"),[a.application_id]));
    assert.equal(Number((await f.db.query<{days:number}>('select extract(epoch from(p.delete_by-a.notice_at))/86400 days from auth_private.verification_applications a join auth_private.verification_proofs p using(application_id)')).rows[0].days),7);
    assert.equal((await f.db.query<{state:string}>('select state from auth_private.member_verifications where account_id=(select account_id from auth_private.accounts where auth_user_id=$1)',[userA])).rows[0].state,'unverified');
    assert.equal((await f.db.query<{restricted:boolean}>('select restricted from auth_private.operational_restrictions where account_id=(select account_id from auth_private.accounts where auth_user_id=$1)',[userA])).rows[0].restricted,true);
    await f.asUser(userA,tx=>tx.query("select public.create_my_verification('current_student','image/png',8)"));
  }finally{await f.db.close();}
});
