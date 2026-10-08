import assert from 'node:assert/strict';
import test from 'node:test';
import { databaseFixture, userA, userB } from './database-fixture';

test('Verification model has private RLS, independent capability and immutable single pending ownership', async () => {
  const f=await databaseFixture();
  try {
    for (const u of [userA,userB]) await f.asUser(u,tx=>tx.query('select public.ensure_my_account()'));
    const accounts=(await f.db.query<{account_id:string;auth_user_id:string}>('select * from auth_private.accounts')).rows;
    const a=accounts.find(x=>x.auth_user_id===userA)!.account_id, b=accounts.find(x=>x.auth_user_id===userB)!.account_id;
    await f.db.query("insert into auth_private.account_capabilities values($1,'admin')",[a]);
    assert.equal((await f.asUser(userA,tx=>tx.query<{ok:boolean}>('select public.has_verification_reviewer() ok'))).rows[0].ok,false);
    await f.db.query("insert into auth_private.account_capabilities values($1,'verification_reviewer')",[b]);
    assert.equal((await f.asUser(userB,tx=>tx.query<{ok:boolean}>('select public.has_verification_reviewer() ok'))).rows[0].ok,true);
    for (const u of [null,userA,userB]) for (const t of ['verification_applications','verification_proofs','verification_events'])
      await assert.rejects(f.asUser(u,tx=>tx.query(`select * from auth_private.${t}`)),/permission denied/);
    const id=(await f.db.query<{application_id:string}>("insert into auth_private.verification_applications(account_id,eligibility) values($1,'incoming_student') returning application_id",[a])).rows[0].application_id;
    await assert.rejects(f.db.query("insert into auth_private.verification_applications(account_id,eligibility) values($1,'current_student')",[a]),/duplicate key/);
    await assert.rejects(f.db.query('update auth_private.verification_applications set account_id=$1 where application_id=$2',[b,id]),/Immutable/);
    await f.db.query("update auth_private.verification_applications set state='expired' where application_id=$1",[id]);
    await assert.rejects(f.db.query("update auth_private.verification_applications set state='pending' where application_id=$1",[id]),/Illegal/);
    assert.equal((await f.db.query<{state:string}>('select state from auth_private.member_verifications where account_id=$1',[a])).rows[0].state,'unverified');
  } finally { await f.db.close(); }
});

test('Verification migration failure rolls back without changing stable account/notices and retries safely',async()=>{
  const f=await databaseFixture({applyMigrations:false});
  try {
    const forward=f.migrations.find(m=>m.name==='202610080008_verification_model.sql')!;
    for(const m of f.migrations.filter(m=>m.name<forward.name)) await f.db.exec(m.sql);
    await f.asUser(userA,tx=>tx.query('select public.ensure_my_account()'));
    const before=(await f.db.query('select * from auth_private.accounts')).rows;
    await assert.rejects(f.db.exec(forward.sql.replace(/commit;\s*$/,'select 1/0; commit;')),/division by zero/);
    await f.db.exec('rollback');
    assert.equal((await f.db.query("select * from pg_class where relname='verification_applications'")).rows.length,0);
    assert.deepEqual((await f.db.query('select * from auth_private.accounts')).rows,before);
    await f.db.exec(forward.sql);
    await assert.rejects(f.db.exec(forward.sql),/already exists/); await f.db.exec('rollback');
    assert.deepEqual((await f.db.query('select * from auth_private.accounts')).rows,before);
  } finally {await f.db.close();}
});
