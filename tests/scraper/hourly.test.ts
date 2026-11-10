import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { collectHourly, validateHourly } from "../../scripts/collect-hourly";
import { runScrape } from "../../src/sources/run";
import { endDb } from "../../src/lib/db";
import { ADAPTERS } from "../../src/sources/registry";
import { fixtureFetch, memoryDatabase } from "./fixtures";

const sha="a".repeat(40);
const env = { GITHUB_REPOSITORY:"lgm645/aichive",GITHUB_EVENT_NAME:"schedule",GITHUB_REF:"refs/heads/main",GITHUB_RUN_ATTEMPT:"1",
  EXPECTED_SHA:sha,COLLECTOR_CHECKOUT_SHA:sha,GITHUB_SHA:"b".repeat(40),AICHIVE_COLLECTION_ENABLED:"true",POLICY_APPROVED:"true",
  DB_DRIVER:"postgres",PG_POOL_MAX:"1",COLLECTOR_DIAGNOSTIC_ONLY:"false",
  DATABASE_URL:"postgresql://aichive_notice_collect_haksa.hxxlyxcgkioadpqzdgnj:synthetic-only@aws-0-ap-northeast-2.pooler.supabase.com:5432/postgres" };
test("scheduled guards reject missing activation, fork/PR, reruns, unreviewed revision and broad DB roles", () => {
  assert.equal(validateHourly(env), env.DATABASE_URL);
  assert.equal(validateHourly({...env,GITHUB_EVENT_NAME:"workflow_dispatch",COLLECTOR_DIAGNOSTIC_ONLY:"true",AICHIVE_COLLECTION_ENABLED:undefined}),env.DATABASE_URL);
  for (const patch of [{AICHIVE_COLLECTION_ENABLED:undefined},{GITHUB_EVENT_NAME:"pull_request"},{GITHUB_REPOSITORY:"fork/aichive"},
    {GITHUB_REF:"refs/heads/feature"},{GITHUB_RUN_ATTEMPT:"2"},{POLICY_APPROVED:"false"},{EXPECTED_SHA:"b".repeat(40)},
    {COLLECTOR_DIAGNOSTIC_ONLY:undefined},{DATABASE_URL:env.DATABASE_URL.replace("aichive_notice_collect_haksa","postgres")}])
    assert.throws(()=>validateHourly({...env,...patch}));
});
test("diagnostic runs never fetch/write; health preflight, partial failure and cleanup control outcome", async () => {
  const events:string[]=[]; const original=globalThis.fetch;
  const io={identity:async()=>{events.push("identity");},readiness:async()=>{events.push("ready");return 0;},
    scope:async()=>{events.push("scope");},health:async()=>{events.push("health");},
    collect:async()=>{events.push("collect");return 2;},close:async()=>{events.push("close");}};
  assert.equal(await collectHourly({...env,COLLECTOR_DIAGNOSTIC_ONLY:"true"},io),0);
  assert.deepEqual(events,["identity","ready","scope","health","close"]);
  events.length=0; assert.equal(await collectHourly(env,io),2); assert.ok(events.includes("collect"));
  assert.equal(globalThis.fetch,original);
  events.length=0;
  assert.equal(await collectHourly({...env,AICHIVE_COLLECTION_PAGINATED_SOURCES:"see, library"},{...io,
    collect:async(ids)=>{assert.deepEqual(ids,["see","library"]);return 0;}}),0);
  events.length=0;
  for(const invalid of ["see,see","other","see,"]) {
    assert.equal(await collectHourly({...env,AICHIVE_COLLECTION_PAGINATED_SOURCES:invalid},io),1);
    assert.equal(events.includes("collect"),false);
  }
  events.length=0; assert.equal(await collectHourly(env,{...io,health:async()=>{throw new Error("secret");}}),1);
  assert.equal(events.includes("collect"),false); assert.equal(events.at(-1),"close");
  assert.equal(await collectHourly({...env,COLLECTOR_DIAGNOSTIC_ONLY:"true"},{...io,close:async()=>{throw new Error();}}),1);
});
test("real collector lifecycle records each result after storage, isolates failures and skips network on start failure", async () => {
  await memoryDatabase(["cse","see"]); const fetcher=fixtureFetch(); const original=ADAPTERS.gnuboard.fetchList;
  const events:string[]=[];
  const lifecycle={start:async(s:string)=>{events.push("start:"+s);return s;},
    finish:async(s:string,token:string,r:any)=>{assert.equal(token,s);events.push("finish:"+s+":"+r.status);}};
  try {
    ADAPTERS.gnuboard.fetchList=async()=>{throw new Error("foreign private data");};
    const partial=await runScrape({concurrent:true,delayMs:0,lifecycle});
    assert.equal(partial.status,"partial_failure");
    assert.ok(events.includes("finish:cse:failed")); assert.ok(events.includes("finish:see:success"));
    const before=fetcher.calls.length;
    const blocked=await runScrape({concurrent:true,delayMs:0,lifecycle:{...lifecycle,start:async()=>{throw new Error();}}});
    assert.equal(blocked.succeeded,0); assert.equal(fetcher.calls.length,before);
    ADAPTERS.gnuboard.fetchList=original;
    const healthFailure=await runScrape({sourceId:"cse",delayMs:0,concurrent:true,lifecycle:{...lifecycle,finish:async()=>{throw new Error();}}});
    assert.equal(healthFailure.status,"failed"); assert.equal(healthFailure.results[0].error,"COLLECTION_HEALTH_FAILED");
    events.length=0; await runScrape({sourceId:"cse",dry:true,concurrent:true,delayMs:0,lifecycle}); assert.equal(events.length,0);
  } finally {ADAPTERS.gnuboard.fetchList=original;fetcher.restore();await endDb();}
});
test("workflow offers two scheduled opportunities with reviewed checkout and credential-free network diagnostics", async () => {
  const text=await readFile(".github/workflows/notice-hourly.yml","utf8");
  assert.match(text,/cron: '17,47 \* \* \* \*'/);assert.match(text,/workflow_dispatch:/);
  assert.match(text,/ref: \$\{\{ vars.AICHIVE_COLLECTION_SHA \}\}/);assert.match(text,/group: scrape/);
  assert.match(text,/cancel-in-progress: false/);assert.match(text,/timeout-minutes: 15/);
  assert.doesNotMatch(text,/db:init|service_role|pull_request_target/);
  assert.ok(text.indexOf("DATABASE_URL:")>text.indexOf("- name: Collect approved"));
  assert.match(text,/default: true/);assert.match(text,/--ignore-scripts/);
  const probe=text.slice(text.indexOf("  network-probe:"));
  assert.match(probe,/github.event_name == 'workflow_dispatch' && inputs.network_only/);
  assert.doesNotMatch(probe,/secrets\.|DATABASE_URL|collect-hourly|continue-on-error/);
  assert.match(text,/!inputs.network_only/);
  assert.match(probe,/persist-credentials: false/);
  assert.match(text,/actions: read/);
  assert.match(text,/steps.due.outputs.collect_due == 'true'/);
});
