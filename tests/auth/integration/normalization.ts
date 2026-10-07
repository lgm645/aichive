import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { mkdtemp, mkdir, readFile, readdir, writeFile, realpath, rm } from 'node:fs/promises';
import path from 'node:path';
import { tmpdir } from 'node:os';
import postgres from 'postgres';
import { createClient } from '@supabase/supabase-js';
import generated from '../../../src/auth/unicode-nickname-data.json';
import vectors from '../unicode/normalization-corpus.json';
import { normalizeNickname } from '../../../src/auth/nickname';
import { nicknameComparisonKey } from '../../../src/auth/nickname-unicode';
import { requireAccount, setNickname } from '../../../src/auth/account';
import { localIntegrationTarget } from './target';
import { pinnedCli } from './local-stack';

const forward='202610070007_pinned_nickname_canonicalization.sql';
const trimSet=String.fromCodePoint(9,10,11,12,13,32,160,5760,8192,8193,8194,8195,8196,8197,8198,8199,8200,8201,8202,8232,8233,8239,8287,12288,65279);
async function run() {
  const target=localIntegrationTarget(process.env),sql=postgres(target.database,{max:3,connect_timeout:5});
  const admin=createClient(target.url,target.secret,{auth:{persistSession:false,autoRefreshToken:false}});
  const ids:string[]=[],accounts:string[]=[];
  const scratch=await mkdtemp(path.join(tmpdir(),'aichive-issue9-nfkc-'));
  const name='aichive_issue9_nfkc_'+randomBytes(8).toString('hex');let created=false;
  let scratchDb:ReturnType<typeof postgres>|undefined;
  const password=randomBytes(24).toString('base64url'),tag=randomBytes(5).toString('hex');
  try {
    // Actual CLI failure/rollback in a new scratch DB, never a populated reset.
    assert.match(name,/^aichive_issue9_nfkc_[a-f0-9]{16}$/);await sql.unsafe(`create database "${name}"`);created=true;
    const url=new URL(target.database);url.pathname='/'+name;
    scratchDb=postgres(url.href,{max:1});
    await scratchDb.unsafe(`create schema auth;create table auth.users(id uuid primary key,email_confirmed_at timestamptz);
      create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
      grant usage on schema auth to anon,authenticated,service_role;`);
    await mkdir(path.join(scratch,'supabase','migrations'),{recursive:true});
    await writeFile(path.join(scratch,'supabase','config.toml'),await readFile('supabase/config.toml'));
    for(const file of (await readdir('supabase/migrations')).filter(f=>f.endsWith('.sql')&&f<forward))await writeFile(path.join(scratch,'supabase','migrations',file),await readFile('supabase/migrations/'+file));
    const initial=pinnedCli(['migration','up','--db-url',url.href],scratch);assert.equal(initial.status,0);
    const fake=['11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222222'];
    await scratchDb`insert into auth.users values (${fake[0]},now()),(${fake[1]},now())`;
    const outlined=String.fromCodePoint(0x1ccf0).repeat(2);
    for(const[i,nickname]of ['00',outlined].entries())await scratchDb.begin(async tx=>{
      await tx.unsafe('set local role authenticated');await tx`select set_config('request.jwt.claim.sub',${fake[i]},true)`;
      await tx`select public.ensure_my_account()`;await tx`select public.set_my_nickname(${nickname})`;
      if(i===0)await tx`select public.withdraw_my_account()`;
    });
    const claims=await scratchDb`select * from auth_private.nickname_claims order by account_id`,profiles=await scratchDb`select * from public.account_profiles order by account_id`,accountRows=await scratchDb`select * from auth_private.accounts order by account_id`;
    const versions=await scratchDb`select * from supabase_migrations.schema_migrations order by version`;
    const previousFunction=(await scratchDb`select pg_get_functiondef('public.set_my_nickname(text)'::regprocedure) as definition`)[0].definition;
    const previousGrants=await scratchDb`select proacl from pg_proc where oid='public.set_my_nickname(text)'::regprocedure`;
    await writeFile(path.join(scratch,'supabase','migrations',forward),await readFile('supabase/migrations/'+forward));
    const failed=pinnedCli(['migration','up','--db-url',url.href],scratch);
    assert.notEqual(failed.status,0);assert.match(failed.stdout+failed.stderr,/canonicalization conflict/);
    assert.deepEqual(await scratchDb`select * from auth_private.nickname_claims order by account_id`,claims);
    assert.deepEqual(await scratchDb`select * from public.account_profiles order by account_id`,profiles);
    assert.deepEqual(await scratchDb`select * from auth_private.accounts order by account_id`,accountRows);
    assert.deepEqual(await scratchDb`select * from supabase_migrations.schema_migrations order by version`,versions);
    assert.equal((await scratchDb`select pg_get_functiondef('public.set_my_nickname(text)'::regprocedure) as definition`)[0].definition,previousFunction);
    assert.deepEqual(await scratchDb`select proacl from pg_proc where oid='public.set_my_nickname(text)'::regprocedure`,previousGrants);
    assert.equal((await scratchDb`select to_regprocedure('auth_private.nickname_nfkc(text)') as routine`)[0].routine,null);
    console.log('PASS actual CLI 007 conflict rollback: active/reserved rows, profiles, account IDs, function/grants and ledger preserved; no collision repair');
    await scratchDb.end();scratchDb=undefined;
    await sql.unsafe(`drop database "${name}"`);created=false;

    const applied=pinnedCli(['migration','up','--local']);assert.equal(applied.status,0);
    const repeat=pinnedCli(['migration','up','--local']);assert.equal(repeat.status,0);
    assert.ok((await sql`select version from supabase_migrations.schema_migrations`).some(r=>r.version==='202610070007'));
    console.log('PASS actual local canonical 007 apply/repeat (prior 001-006 unchanged)');
    const clients=[];
    for(let i=0;i<2;i++) {
      const email=`issue9-nfkc-${tag}-${i}@example.invalid`,made=await admin.auth.admin.createUser({email,password,email_confirm:true});
      assert.ok(made.data.user&&!made.error);ids.push(made.data.user.id);
      const client=createClient(target.url,target.key,{auth:{persistSession:false,autoRefreshToken:false}});
      assert.equal((await client.auth.signInWithPassword({email,password})).error,null);
      const account=await requireAccount(client);accounts.push(account.account_id);clients.push(client);
    }
    const[a,b]=clients;
    await setNickname(a,'00');await setNickname(b,'PreviousB_'+tag);
    const before=await sql`select * from auth_private.nickname_claims where account_id=any(${accounts}::uuid[]) order by account_id`;
    const exploit=await b.rpc('set_my_nickname',{p_nickname:outlined});assert.equal(exploit.error?.code,'23505');
    assert.deepEqual(await sql`select * from auth_private.nickname_claims where account_id=any(${accounts}::uuid[]) order by account_id`,before);
    assert.equal((await b.from('account_profiles').select('nickname').eq('account_id',accounts[1]).single()).data?.nickname,'PreviousB_'+tag);
    assert.ok((await b.rpc('set_my_nickname',{p_nickname:outlined,p_nickname_key:'forged'})).error);
    assert.ok((await b.from('account_profiles').update({nickname:outlined}).eq('account_id',accounts[1])).error);
    assert.ok((await b.schema('auth_private').rpc('nickname_nfkc',{value:outlined})).error);
    assert.equal((await sql`select count(*)::int as n from auth_private.nickname_claims where account_id=any(${accounts}::uuid[])`)[0].n,2);
    for(const role of ['anon','authenticated'])for(const routine of ["nickname_unicode16_data()","nickname_nfkc('00')","nickname_comparison_key('00')","valid_nickname('00')"])await assert.rejects(sql.begin(async tx=>{await tx.unsafe('set local role '+role);await tx.unsafe('select auth_private.'+routine);}), (e:unknown)=>!!e&&typeof e==='object'&&'code' in e&&e.code==='42501');
    console.log('PASS actual direct ordinary-JWT PostgREST exploit/key-parameter/private-helper/direct-write bypass rejection; losing previous nickname and complete claims preserved');

    const candidates=new Set<string>();
    const add=(value:string)=>{try{normalizeNickname(value);candidates.add(value);}catch{}};
    for(const c of Object.keys(generated.decomposition))add(c.repeat(2));
    const core=[...candidates];
    for(const columns of vectors)for(const value of columns){add(value);add(value.repeat(2));}
    for(const[c,fold]of Object.entries(generated.fold)){add(c.repeat(2));add(fold.repeat(2));}
    for(const value of ['  ＡＢ１２  ','ÅA','A\u030aA','가나','가나','ΟΣ','ος','Straße','STRASSE','𐐀𐐁',outlined,'_ab-',' '.repeat(235)+'𐐀'.repeat(20)])add(value);
    // Full independent official conformance, even outside nickname inputs,
    // validates DB combining-order/composition/exclusion/Hangul mechanics.
    const conformance=new Map<string,string>();for(const columns of vectors)for(const value of columns)conformance.set(value,columns[3]);
    const conformanceInputs=[...conformance.keys()];let conformanceMismatches=0;
    for(let offset=0;offset<conformanceInputs.length;offset+=500){
      const rows=await sql`select value,auth_private.nickname_nfkc(value) as normalized from unnest(${conformanceInputs.slice(offset,offset+500)}::text[]) value`;
      for(const r of rows)if(r.normalized!==conformance.get(r.value))conformanceMismatches++;
    }
    assert.equal(conformanceMismatches,0);console.log(JSON.stringify({actualDBOfficialConformance:'PASS',vectors:vectors.length,distinctInputs:conformanceInputs.length,mismatches:conformanceMismatches}));
    // Compare the actual DB key function used by the RPC and CHECK constraint,
    // then exercise every accepted input through the real mutation as the
    // authenticated non-owner PostgreSQL role with this genuine user's subject.
    let mismatches=0,legacyMismatches=0,mutations=0;
    for(let offset=0;offset<core.length;offset+=200) {
      const rows=await sql`select value,normalize(value,NFKC) as legacy from unnest(${core.slice(offset,offset+200)}::text[]) value`;
      for(const r of rows)if(r.legacy!==r.value.normalize('NFKC'))legacyMismatches++;
    }
    await setNickname(a,'Corpus_'+tag);
    const corpus=[...candidates];
    for(let offset=0;offset<corpus.length;offset+=200) {
      const batch=corpus.slice(offset,offset+200);
      const keys=await sql`select value,auth_private.nickname_nfkc(btrim(value,${trimSet})) as display,auth_private.nickname_comparison_key(btrim(value,${trimSet})) as key from unnest(${batch}::text[]) value`;
      for(const r of keys)if(r.display!==normalizeNickname(r.value)||r.key!==nicknameComparisonKey(normalizeNickname(r.value)))mismatches++;
      const result=await sql.begin(async tx=>{
        await tx.unsafe('set local role authenticated');await tx`select set_config('request.jwt.claim.sub',${ids[0]},true)`;
        return tx`select value,public.set_my_nickname(value) as display from unnest(${batch}::text[]) with ordinality as inputs(value,n) order by n`;
      });
      assert.equal(result.length,batch.length);for(const r of result)assert.equal(r.display,normalizeNickname(r.value));
      const claim=(await sql`select nickname,nickname_key from auth_private.nickname_claims where account_id=${accounts[0]}`)[0];
      assert.equal(claim.nickname,normalizeNickname(batch.at(-1)));assert.equal(claim.nickname_key,nicknameComparisonKey(claim.nickname));
      mutations+=batch.length;
      if(offset%2000===0)console.log(JSON.stringify({actualNormalizationProgress:mutations,total:corpus.length,mismatches}));
    }
    assert.equal(mismatches,0);assert.equal(legacyMismatches,36);
    console.log(JSON.stringify({broadEquivalence:'PASS',acceptedCompatibilityCandidates:core.length,acceptedCorpus:corpus.length,actualAuthenticatedRoleMutations:mutations,legacyNormalizationMismatches:legacyMismatches,newAppDBMismatches:mismatches,officialConformanceVectors:vectors.length}));
    await setNickname(a,'PriorA_'+tag);await setNickname(b,'PriorB_'+tag);
    const beforeRace=await sql`select * from auth_private.nickname_claims where account_id=any(${accounts}::uuid[]) order by account_id`;
    const race='00'+tag,outlinedRace=outlined+tag;
    const outcomes=await Promise.all([a.rpc('set_my_nickname',{p_nickname:race}),b.rpc('set_my_nickname',{p_nickname:outlinedRace})]);
    assert.equal(outcomes.filter(r=>!r.error).length,1);assert.equal(outcomes.filter(r=>r.error?.code==='23505').length,1);
    const loser=outcomes[0].error?0:1;
    assert.deepEqual((await sql`select * from auth_private.nickname_claims where account_id=${accounts[loser]}`)[0],beforeRace.find(r=>r.account_id===accounts[loser]));
    assert.equal((await sql`select nickname from public.account_profiles where account_id=${accounts[loser]}`)[0].nickname,(loser===0?'PriorA_':'PriorB_')+tag);
    assert.equal((await sql`select count(*)::int as n from auth_private.nickname_claims where nickname_key=${nicknameComparisonKey(race)}`)[0].n,1);
    const reserved='00r'+tag;
    await setNickname(a,reserved);await sql`update auth_private.archive_identity set public_attribution='retained' where account_id=${accounts[0]}`;
    assert.equal((await a.rpc('withdraw_my_account')).error,null);
    const bBeforeReserved=await sql`select * from auth_private.nickname_claims where account_id=${accounts[1]}`;
    assert.equal((await b.rpc('set_my_nickname',{p_nickname:outlined+'r'+tag})).error?.code,'23505');
    assert.deepEqual(await sql`select * from auth_private.nickname_claims where account_id=${accounts[1]}`,bBeforeReserved);
    assert.equal((await sql`select state from auth_private.nickname_claims where account_id=${accounts[0]}`)[0].state,'reserved');
    assert.equal((await b.from('account_profiles').select('nickname').eq('account_id',accounts[0])).data?.length,0);
    assert.equal((await a.from('account_profiles').select('*')).data?.length,0);
    assert.ok((await a.rpc('set_my_nickname',{p_nickname:'Stale_'+tag})).error);
    assert.equal((await sql`select count(*)::int as n from auth_private.nickname_claims where account_id=any(${accounts}::uuid[])`)[0].n,2);
    console.log('PASS actual normalization-equivalent concurrent ordinary-JWT claims exactly one winner, loser preservation/no orphan; retained withdrawn reservation collision/stale write/RLS denial');
  } finally {
    for(const id of ids)await admin.auth.admin.deleteUser(id);
    if(accounts.length)await sql.begin(async tx=>{
      for(const table of ['password_recoveries','cleanup_jobs','nickname_claims','account_profiles','archive_identity','account_capabilities','operational_restrictions','member_verifications'])await tx.unsafe(`delete from ${table==='account_profiles'?'public':'auth_private'}.${table} where account_id=any($1::uuid[])`,[accounts]);
      await tx`delete from auth_private.accounts where account_id=any(${accounts}::uuid[])`;
    });
    if(scratchDb)await scratchDb.end();if(created){assert.match(name,/^aichive_issue9_nfkc_[a-f0-9]{16}$/);await sql.unsafe(`drop database "${name}"`);}
    await sql.end();const resolved=await realpath(scratch),root=await realpath(tmpdir());assert.ok(resolved.startsWith(root+path.sep)&&path.basename(resolved).startsWith('aichive-issue9-nfkc-'));await rm(resolved,{recursive:true});
  }
}
run().catch((error:unknown)=>{const e=error as {name?:string;code?:string;stack?:string};console.error(JSON.stringify({result:'FAIL actual nickname normalization',errorClass:e.name,code:e.code,source:e.stack?.match(/normalization\.ts:\d+:\d+/)?.[0],sensitiveDetailsSuppressed:true}));process.exitCode=1;});
