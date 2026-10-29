import assert from "node:assert/strict";
import postgres from "postgres";
import {noticeFixtures} from "./fixture";
import {manualCollection} from "../../../src/sources/manual-collection";
import {fixtureHtml} from "../../scraper/fixtures";
import {SOURCES} from "../../../src/sources/config";
import {refreshSources} from "../../../src/notices/manual-refresh";

async function run(){
 const f=await noticeFixtures(),{sql,target,users:[a,b],tag}=f;
 const synthetic="Synthetic-QA81-Local-Only!";
 const manual=new URL(target.database);manual.username="aichive_notice_manual";manual.password=synthetic;
 const config={url:manual.toString(),local:true};
 const oldHealth=await sql`select * from notice_private.collection_health where source_id in ('see','cse')`;
 const oldHosts=await sql`select host,next_request_at::text from notice_private.collection_hosts where host in ('see.knu.ac.kr','cse.knu.ac.kr')`;
 const pools:ReturnType<typeof postgres>[]=[];let sent=0,version=1,fail=false;
 try{
  const [command]=await sql`select format('alter role aichive_notice_manual login password %L',${synthetic}::text) statement`;
  await sql.unsafe(command.statement);
  assert.equal((await sql`select id from public.notices where id='see:9001'`).length,0);
  f.noticeIds.add("see:9001");
  for(let i=0;i<8;i++)pools.push(postgres(config.url,{max:1,prepare:false,onnotice:()=>{}}));
  const claims=await Promise.all(pools.map(p=>p`select notice_private.begin_collection_attempt('cse') token`));
  const tokens=claims.map(rows=>rows[0].token).filter(Boolean);
  assert.equal(tokens.length,1,"eight independent connections must claim one source exactly once");
  await sql`select notice_private.finish_collection_attempt('cse',${tokens[0]}::uuid,'SOURCE_FETCH_FAILED')`;
  console.log('PASS actual manual refresh: eight-connection shared admission has one winner');
  const io={send:async()=>{sent++;return new Response(fail?"<table></table>":fixtureHtml(SOURCES.find(s=>s.id==='see')!,`수동 확인 ${tag} 버전${version}`),{headers:{'content-type':'text/html; charset=utf-8'}});}};
  const first=await manualCollection(config,['see'],io);assert.equal(first.status,'success');assert.equal(sent,1);assert.equal(first.totalNew,1);
  const before=(await sql`select * from public.notices where id='see:9001'`)[0];
  const second=await manualCollection(config,['see'],io);assert.equal(second.results[0].status,'skipped');assert.equal(sent,1);
  await new Promise(resolve=>setTimeout(resolve,5100));version=2;
  const third=await manualCollection(config,['see'],io);assert.equal(third.status,'success');assert.equal(sent,2);assert.equal(third.totalNew,0);
  const after=(await sql`select * from public.notices where id='see:9001'`)[0];
  assert.equal(after.title,`수동 확인 ${tag} 버전2`);assert.deepEqual(after.first_seen_at,before.first_seen_at);
  console.log('PASS actual manual refresh: immediate second request does not fetch; five seconds later fetch updates content and preserves ID/first_seen');
  const success=(await sql`select last_success_at from notice_private.collection_health where source_id='see'`)[0].last_success_at;
  await new Promise(resolve=>setTimeout(resolve,5100));fail=true;
  const failure=await manualCollection(config,['see'],io);assert.equal(failure.status,'failed');
  const saved=(await sql`select * from public.notices where id='see:9001'`)[0];assert.equal(saved.title,after.title);
  assert.deepEqual((await sql`select last_success_at from notice_private.collection_health where source_id='see'`)[0].last_success_at,success);
  console.log('PASS actual manual refresh: empty upstream result fails truthfully without losing notices/last success');
  await a.client.rpc('set_my_notice_subscription',{p_source_id:'cse',p_subscribed:true});
  const scopeCheck=await a.client.rpc('get_manual_notice_sources',{p_scope:'mine',p_source_id:null});
  assert.equal(scopeCheck.error,null,"real PostgREST account-scoped selection must succeed");
  assert.ok((await refreshSources(a.client,{scope:'mine'})).includes('cse'));
  assert.equal((await refreshSources(b.client,{scope:'mine'})).includes('cse'),false);
  const low=pools[0];await assert.rejects(low`select id from auth.users`);await assert.rejects(low`select account_id from notice_private.subscriptions`);
  console.log('PASS actual manual refresh: unverified members retain scoped collection; runtime writer cannot read Auth/subscriptions');
 }finally{
  await Promise.all(pools.map(p=>p.end({timeout:2})));
  try { await sql.begin(async tx=>{
   await tx`delete from notice_private.collection_health where source_id in ('see','cse')`;
   for(const row of oldHealth)await tx`insert into notice_private.collection_health ${tx(row)}`;
   for(const row of oldHosts)await tx`update notice_private.collection_hosts set next_request_at=${row.next_request_at}::text::timestamptz where host=${row.host}`;
  }); } finally {
   try { await sql`alter role aichive_notice_manual nologin password null`; }
   finally { await f.cleanup(); }
  }
 }
}
run().catch(e=>{console.error(JSON.stringify({result:'FAIL actual manual refresh',name:e.name,code:e.code,source:e.stack?.match(/manual-refresh\.ts:\d+:\d+/)?.[0],valuesSuppressed:true}));process.exitCode=1;});
