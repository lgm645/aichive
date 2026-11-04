import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {NextRequest,NextResponse} from 'next/server';
import ts from 'typescript';
import {AuthError} from '../../src/auth/public';
import {databaseFixture,userA,userB} from './database-fixture';
import type {SupabaseClient} from '@supabase/supabase-js';
import {providerFixture} from './provider-fixture';
import {reviewerProof,reviewerProofType} from '../../src/auth/verification';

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

test('MIME-specific viewer selection exposes only authorized type and every later signed access rechecks identity/capability',async()=>{
  const f=providerFixture(),id='55555555-5555-4555-8555-555555555555',object='66666666-6666-4666-8666-666666666666';
  let capable=true,mime='application/pdf',signed=0;
  const client={...f.client,rpc:async(name:string,args?:Record<string,unknown>)=>{
    if(name!=='authorize_verification_proof')return f.client.rpc(name);
    assert.deepEqual(args,{p_application_id:id});
    return capable?{data:{object_name:object,mime_type:mime,email:'private',signed_url:'must-not-escape'},error:null}:{data:null,error:{code:'42501'}};
  }} as unknown as SupabaseClient;
  const signer=async(value:string)=>{assert.equal(value,object);signed++;return 'https://example.invalid/temporary';};
  assert.equal(await reviewerProofType(client,id),'application/pdf');assert.equal(signed,0);
  assert.deepEqual(await reviewerProof(client,id,signer),{signed_url:'https://example.invalid/temporary',mime_type:'application/pdf',expires_in:60});
  capable=false;
  await assert.rejects(reviewerProofType(client,id),/forbidden/);await assert.rejects(reviewerProof(client,id,signer),/forbidden/);assert.equal(signed,1);
  capable=true;mime='text/html';await assert.rejects(reviewerProofType(client,id),/unavailable/);assert.equal(signed,1);
  f.state.withdrawn=true;await assert.rejects(reviewerProofType(client,id),/withdrawn/);
});

test('proof route denies before creating a signer and separates signer outages from denied access', async () => {
  const id = '55555555-5555-4555-8555-555555555555';
  const object = '66666666-6666-4666-8666-666666666666';
  const f = providerFixture();
  let allowed = false, configured = false, signerCalls = 0;
  const client = { ...f.client, rpc: async (name: string) => {
    if (name !== 'authorize_verification_proof') return f.client.rpc(name);
    return allowed
      ? { data: { object_name: object, mime_type: 'image/png' }, error: null }
      : { data: null, error: { code: '42501' } };
  } };
  const code = ts.transpileModule(readFileSync('src/app/account/verification/proof/[id]/route.ts', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const dependencies: Record<string, unknown> = {
    'next/server': { NextRequest, NextResponse },
    '../../../../auth/context': { routeAuth: () => ({ client }) },
    '../../../../../auth/public': { AuthError },
    '../../../../../auth/verification': { reviewerProof },
    '../../../../../platform/auth/verification-storage': { proofSigner: () => {
      signerCalls++;
      if (!configured) throw new Error('private storage diagnostic');
      return async (name: string) => {
        assert.equal(name, object);
        return 'https://storage.example.invalid/temporary';
      };
    } },
  };
  const exports = {} as { GET: (request: NextRequest, context: { params: Promise<{ id: string }> }) => Promise<NextResponse> };
  runInNewContext(code, { exports, process: { env: {} }, require(name: string) {
    assert(Object.hasOwn(dependencies, name)); return dependencies[name];
  } });
  const get = () => exports.GET(new NextRequest('https://example.invalid/account/verification/proof/' + id), { params: Promise.resolve({ id }) });
  const denied = await get();
  assert.equal(denied.status, 403);
  assert.equal(signerCalls, 0);
  allowed = true;
  const outage = await get();
  assert.equal(outage.status, 503);
  assert.equal(outage.headers.get('location'), null);
  assert.doesNotMatch(await outage.text(), /private storage diagnostic/);
  configured = true;
  const authorized = await get();
  assert.equal(authorized.status, 302);
  assert.equal(authorized.headers.get('location'), 'https://storage.example.invalid/temporary');
  for (const response of [denied, outage, authorized]) assert.match(response.headers.get('cache-control')!, /private, no-store/);
});
