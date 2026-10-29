import test from "node:test";
import assert from "node:assert/strict";
import {databaseFixture,userA,userB} from "../auth/database-fixture";
import {upsertNotices,withDatabaseDriver,type Driver} from "../../src/lib/db";
import {manualCollectorConfig} from "../../src/platform/notices/collector-config";
import {refreshSelection} from "../../src/notices/manual-refresh";
import {requestFetcher,sourceListUrl} from "../../src/sources/request-fetch";

test("shared source claim blocks concurrent/recent starts; expired worker cannot write and host pacing is shared",async()=>{
 const {db,asUser}=await databaseFixture();
 const scoped:Driver={kind:"postgres",query:async(t,p)=>(await db.query(t,p)).rows as any[],exec:async t=>{await db.exec(t);},end:async()=>{}};
 const begin=async()=>((await db.query("select notice_private.begin_collection_attempt('cse') token")).rows[0] as any).token;
 try{
  for(const id of [null,"11111111-1111-4111-8111-111111111111"]){
   await assert.rejects(asUser(id,tx=>tx.query("select * from notice_private.collection_hosts")),{code:"42501"});
   await assert.rejects(asUser(id,tx=>tx.query("select notice_private.begin_collection_attempt('cse')")),{code:"42501"});
  }
  await db.exec("set role aichive_notice_manual");
  const token=await begin();assert.ok(token);assert.equal(await begin(),null);
  const first=(await db.query("select notice_private.reserve_collection_request('cse',$1) at",[token])).rows[0] as any;
  const next=(await db.query("select notice_private.reserve_collection_request('cse',$1) at",[token])).rows[0] as any;
  assert.equal(new Date(next.at).getTime()-new Date(first.at).getTime(),10000);
  await db.query("select notice_private.postpone_collection_host('cse',$1,120)",[token]);
  const backoff=(await db.query("select notice_private.collection_request_not_before('cse',$1) at",[token])).rows[0] as any;
  assert.ok(new Date(backoff.at).getTime()>Date.now()+119000);
  await assert.rejects(db.query("update notice_private.collection_hosts set interval_ms=0"),{code:"42501"});
  await assert.rejects(db.query("select id from auth.users"),{code:"42501"});
  const item={sourceId:"cse",sourceName:"fixture",category:"소식",title:"first",url:"https://example.invalid/list",externalId:"qa81",publishedAt:null,publishedDate:null};
  await withDatabaseDriver(scoped,()=>upsertNotices([item],{source:"cse",token}));
  await db.query("select notice_private.finish_collection_attempt('cse',$1,null)",[token]);
  assert.equal(await begin(),null);
  const success=(await db.query("select last_success_at from notice_private.collection_health where source_id='cse'")).rows[0] as any;
  await db.exec("reset role; update notice_private.collection_health set last_attempt_at=clock_timestamp()-interval '6 seconds' where source_id='cse'; set role aichive_notice_manual");
  const second=await begin();assert.ok(second);assert.notEqual(second,token);
  await assert.rejects(withDatabaseDriver(scoped,()=>upsertNotices([{...item,title:"stale overwrite"}],{source:"cse",token})));
  await db.query("select notice_private.finish_collection_attempt('cse',$1,'SOURCE_FETCH_FAILED')",[second]);
  const failed=(await db.query("select last_success_at,status from notice_private.collection_health where source_id='cse'")).rows[0] as any;
  assert.equal(failed.status,"failed");assert.deepEqual(failed.last_success_at,success.last_success_at);
  assert.equal(((await db.query("select title from public.notices where id='cse:qa81'")).rows[0] as any).title,"first");
 }finally{await db.exec("reset role");await db.close();}
});

test("manual config requires explicit gate, exact notice-only identity and isolated target; request rejects forged URLs",()=>{
 assert.equal(manualCollectorConfig({}),null);
 const env={AICHIVE_MANUAL_COLLECTION_ENABLED:"true",AICHIVE_MANUAL_COLLECTION_LOCAL:"1",NEXT_PUBLIC_SUPABASE_URL:"http://127.0.0.1:54321",AICHIVE_MANUAL_COLLECTOR_DATABASE_URL:"postgres://aichive_notice_manual:synthetic@127.0.0.1:54322/postgres"};
 assert.equal(manualCollectorConfig(env)?.local,true);
 for(const url of [env.AICHIVE_MANUAL_COLLECTOR_DATABASE_URL.replace("manual:","collect_haksa:"),"postgres://postgres:synthetic@127.0.0.1:54322/postgres",env.AICHIVE_MANUAL_COLLECTOR_DATABASE_URL.replace(":54322",":5432"),"postgres://aichive_notice_manual:synthetic@other.example/postgres"]){
  assert.throws(()=>manualCollectorConfig({...env,AICHIVE_MANUAL_COLLECTOR_DATABASE_URL:url}));
 }
 assert.deepEqual(refreshSelection({scope:"mine"}),{scope:"mine"});
 for(const input of [{scope:"source"},{scope:"all",url:"https://example.com"},{scope:"all",account_id:"forged"},{scope:"invalid"}])assert.throws(()=>refreshSelection(input));
});

test("manual scope derives subscriptions from current confirmed account and never includes unsupported/paused sources",async()=>{
 const {db,asUser}=await databaseFixture();
 try{
  for(const who of [userA,userB])await asUser(who,tx=>tx.query("select public.ensure_my_account()"));
  await asUser(userA,tx=>tx.query("select public.set_my_notice_subscription('cse',true)"));
  const mine=async(who:string)=>asUser(who,async tx=>((await tx.query("select public.get_manual_notice_sources('mine') ids")).rows[0] as any).ids);
  assert.ok((await mine(userA)).includes('cse'));assert.equal((await mine(userB)).includes('cse'),false);
  await db.query("update public.notice_sources set state='paused' where source_id='cse'");
  assert.equal((await mine(userA)).includes('cse'),false);
  await assert.rejects(asUser(null,tx=>tx.query("select public.get_manual_notice_sources('all')")),{code:'42501'});
  await assert.rejects(asUser(userA,tx=>tx.query("select public.get_manual_notice_sources('source')")),{code:'22023'});
 }finally{await db.close();}
});

test("request fetch rejects arbitrary URLs/redirects, limits requests/body, and shares Retry-After without changing global fetch",async()=>{
 const original=globalThis.fetch;let sent=0,postponed=0;
 const network=requestFetcher({io:{reserve:async()=>0,ready:async()=>0,now:()=>0,pause:async()=>{},postpone:async(_s,_t,n)=>{postponed=n;},send:async(_url,init)=>{sent++;assert.equal(init?.redirect,"error");return new Response("limited",{status:429,headers:{"retry-after":"120"}});}}});
 const send=network.forSource("cse","synthetic-token"),url=sourceListUrl("cse");
 await assert.rejects(send("http://127.0.0.1/private"));assert.equal(sent,0);
 assert.equal((await send(url)).status,429);assert.equal(postponed,120);
 await send(url);await send(url);await assert.rejects(send(url));assert.equal(sent,3);
 assert.equal(globalThis.fetch,original);
 const large=requestFetcher({io:{reserve:async()=>0,ready:async()=>0,now:()=>0,pause:async()=>{},send:async()=>new Response("x",{headers:{"content-length":String(9*1024*1024)}})}});
 await assert.rejects(large.forSource("cse","synthetic-token")(url));
});

test("reserved fetch rechecks a later shared Retry-After before sending",async()=>{
 let now=0,checks=0,sentAt=-1;
 const network=requestFetcher({io:{reserve:async()=>10,ready:async()=>[50,100,0][checks++],now:()=>now,pause:async ms=>{now+=ms;},
  send:async()=>{sentAt=now;return new Response("fixture");}}});
 await network.forSource("seeai","synthetic-token")(sourceListUrl("seeai"));
 assert.equal(checks,3);assert.equal(sentAt,100);
});
