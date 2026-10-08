import assert from 'node:assert/strict';
import test from 'node:test';
import {databaseFixture,userA,userB} from './database-fixture';

test('Private Storage model allows only own reserved insert; all direct reads/overwrites/deletes including admin/reviewer denied',async()=>{
  const f=await databaseFixture();
  try{
    for(const u of [userA,userB]) await f.asUser(u,tx=>tx.query('select public.ensure_my_account()'));
    const a=(await f.asUser(userA,tx=>tx.query<{v:{application_id:string;object_name:string}}>("select public.create_my_verification('current_student','image/png',8) v"))).rows[0].v;
    const insert=(u:string|null)=>f.asUser(u,tx=>tx.query("insert into storage.objects(bucket_id,name,metadata) values('verification-proofs',$1,'{\"mimetype\":\"image/png\",\"size\":8}')",[a.object_name]));
    for(const u of [null,userB]) await assert.rejects(insert(u),/row-level security|permission denied/);
    await insert(userA);
    await f.db.exec("create policy unrelated_permissive on storage.objects for all to anon,authenticated using(true) with check(true)");
    for(const u of [null,userA,userB]){
      assert.equal((await f.asUser(u,tx=>tx.query("select * from storage.objects where bucket_id='verification-proofs'"))).rows.length,0);
      assert.equal((await f.asUser(u,tx=>tx.query("delete from storage.objects where bucket_id='verification-proofs' returning *"))).rows.length,0);
      assert.equal((await f.asUser(u,tx=>tx.query("update storage.objects set name='overwrite' where bucket_id='verification-proofs' returning *"))).rows.length,0);
    }
    await f.asUser(userA,tx=>tx.query('select public.finalize_my_verification($1)',[a.application_id]));
    await assert.rejects(insert(userA),/row-level security/);
    await assert.rejects(f.asUser(userA,tx=>tx.query('select public.authorize_verification_proof($1)',[a.application_id])),/Reviewer/);
    await f.db.query("insert into auth_private.account_capabilities select account_id,'admin' from auth_private.accounts where auth_user_id=$1",[userB]);
    await assert.rejects(f.asUser(userB,tx=>tx.query('select public.authorize_verification_proof($1)',[a.application_id])),/Reviewer/);
    await f.db.query("insert into auth_private.account_capabilities select account_id,'verification_reviewer' from auth_private.accounts where auth_user_id=$1",[userB]);
    const authorized=(await f.asUser(userB,tx=>tx.query<{v:{object_name:string}}>('select public.authorize_verification_proof($1) v',[a.application_id]))).rows[0].v;
    assert.equal(authorized.object_name,a.object_name);
    assert.equal((await f.asUser(userB,tx=>tx.query('select * from storage.objects'))).rows.length,0);
    await f.asUser(userA,tx=>tx.query('select public.cancel_my_verification($1)',[a.application_id]));
    await assert.rejects(f.asUser(userB,tx=>tx.query('select public.authorize_verification_proof($1)',[a.application_id])),/unavailable/);
  }finally{await f.db.close();}
});
