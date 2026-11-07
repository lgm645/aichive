import assert from "node:assert/strict";
import test from "node:test";
import net from "node:net";
import { once } from "node:events";
import { getGlobalDispatcher } from "undici";
import { fetchHtml, waitForRetry, type FetchRetryPolicy } from "../../src/lib/http";
import { classifyHttpFailure, CollectorHttpError } from "../../src/lib/http-failure";
import { requestFetcher, sourceListUrl, type CollectorRequestDiagnostic } from "../../src/sources/request-fetch";
import { runScrape } from "../../src/sources/run";
import { getNotices, endDb } from "../../src/lib/db";
import { SOURCES } from "../../src/sources/config";
import { ADAPTERS } from "../../src/sources/registry";
import { createCollectorTransport, withCollectorTransport } from "../../scripts/collector-transport";
import { fixtureHtml, memoryDatabase } from "./fixtures";

const secret="synthetic-password https://user:synthetic-token@example.invalid/private";
const connectError=()=>new TypeError(secret,{cause:Object.assign(new Error(secret),{code:"UND_ERR_CONNECT_TIMEOUT"})});
const policy=(waits:number[],signal=new AbortController().signal):FetchRetryPolicy=>({
  delaysMs:[10000,30000],signal,wait:async ms=>{waits.push(ms);},
});
const quietIO={reserve:async()=>0,ready:async()=>0,postpone:async()=>{},pause:async()=>{}};

test("allowlisted nested and aggregate causes distinguish failures without copying foreign text",()=>{
  assert.deepEqual(classifyHttpFailure(connectError()),{code:"CONNECT_TIMEOUT",retryable:true});
  for(const [code,expected] of [["EAI_AGAIN","DNS_FAILURE"],["ECONNRESET","CONNECTION_RESET"],
    ["CERT_HAS_EXPIRED","TLS_FAILURE"],["UND_ERR_BODY_TIMEOUT","REQUEST_TIMEOUT"]]){
    assert.equal(classifyHttpFailure(new AggregateError([Object.assign(new Error(secret),{code})],secret)).code,expected);
  }
  const cycle:any={message:secret};cycle.cause=cycle;
  assert.equal(classifyHttpFailure(cycle).code,"UNKNOWN");
  assert.equal(classifyHttpFailure({get code(){throw new Error(secret);}}).code,"UNKNOWN");
  assert.equal(JSON.stringify(classifyHttpFailure(cycle)).includes("synthetic"),false);
  assert.equal(JSON.stringify(classifyHttpFailure(new CollectorHttpError({code:secret as any,retryable:true}))).includes("synthetic"),false);
});

test("scheduled transient failures recover on the third request after spread waits; default callers retain retries",async()=>{
  const waits:number[]=[];let calls=0;
  assert.equal(await fetchHtml("https://example.invalid/fixture",{
    retries:99,retryPolicy:policy(waits),fetcher:async()=>{calls++;if(calls<3)throw connectError();return new Response("recovered");},
  }),"recovered");
  assert.equal(calls,3);assert.deepEqual(waits,[10000,30000]);
  calls=0;waits.length=0;
  await assert.rejects(fetchHtml("https://example.invalid/fixture",{retries:99,retryPolicy:policy(waits),
    fetcher:async()=>{calls++;throw connectError();}}));
  assert.equal(calls,3);assert.deepEqual(waits,[10000,30000]);
  calls=0;
  await assert.rejects(fetchHtml("https://example.invalid/fixture",{retryBaseMs:0,
    fetcher:async()=>{calls++;throw new Error("COLLECTOR_HTTP_SCOPE_INVALID");}}));
  assert.equal(calls,3,"manual/default behavior is unchanged");
});

test("Retry-After wins over spread waits; long deferrals and client errors do not re-request",async()=>{
  const waits:number[]=[];let calls=0;
  assert.equal(await fetchHtml("https://example.invalid/fixture",{retryPolicy:policy(waits),fetcher:async()=>{
    return ++calls===1?new Response(null,{status:429,headers:{"retry-after":"12"}}):new Response("ok");
  }}),"ok");
  assert.deepEqual(waits,[12000]);
  for(const response of [()=>new Response(null,{status:503,headers:{"retry-after":"120"}}),
    ()=>new Response(null,{status:403})]){
    calls=0;waits.length=0;
    await assert.rejects(fetchHtml("https://example.invalid/fixture",{retryPolicy:policy(waits),fetcher:async()=>{calls++;return response();}}));
    assert.equal(calls,1);assert.deepEqual(waits,[]);
  }
});

test("deadline interrupts backoff before any next request",async()=>{
  const abort=new AbortController();let calls=0;
  await assert.rejects(fetchHtml("https://example.invalid/fixture",{
    retryPolicy:{...policy([],abort.signal),wait:async(_ms,signal)=>{abort.abort();signal.throwIfAborted();}},
    fetcher:async()=>{calls++;throw connectError();},
  }));
  assert.equal(calls,1);
  const waiting=new AbortController();
  const pending=waitForRetry(30000,waiting.signal);waiting.abort();
  await assert.rejects(pending);
});

test("guard, state and response diagnostics are safe; terminal failures do not spend extra network attempts",async()=>{
  const records:CollectorRequestDiagnostic[]=[];let calls=0;
  const network=requestFetcher({onDiagnostic:r=>records.push(r),io:{...quietIO,
    send:async()=>{calls++;throw connectError();}}});
  const source="knussw",url=sourceListUrl(source),send=network.forSource(source,"synthetic-token");
  const waits:number[]=[];
  await assert.rejects(fetchHtml(url,{fetcher:send,retryPolicy:policy(waits,network.signalForSource(source,"synthetic-token"))}));
  assert.equal(calls,3);assert.deepEqual(records.map(r=>r.code),["CONNECT_TIMEOUT","CONNECT_TIMEOUT","CONNECT_TIMEOUT"]);
  await assert.rejects(send(url));assert.equal(calls,3);
  await assert.rejects(send("https://example.invalid/"+secret));assert.equal(calls,3);
  assert.equal(records.at(-1)?.code,"SCOPE_REJECTED");
  assert.equal(JSON.stringify(records).includes("synthetic"),false);
  assert.equal(JSON.stringify(records).includes("https"),false);
  const blocked=requestFetcher({onDiagnostic:r=>records.push(r),io:{...quietIO,
    reserve:async()=>{throw new Error(secret);},send:async()=>{calls++;return new Response("unexpected");}}});
  const before=calls;
  await assert.rejects(fetchHtml(sourceListUrl("cse"),{fetcher:blocked.forSource("cse","test"),
    retryPolicy:policy([],blocked.signalForSource("cse","test"))}));
  assert.equal(calls,before);assert.equal(records.at(-1)?.code,"COLLECTION_STATE_FAILED");
  const body=requestFetcher({onDiagnostic:r=>records.push(r),io:{...quietIO,
    send:async()=>{calls++;return new Response("x",{headers:{"content-length":String(9*1024*1024)}});}}});
  await assert.rejects(fetchHtml(sourceListUrl("see"),{fetcher:body.forSource("see","test"),
    retryPolicy:policy([],body.signalForSource("see","test"))}));
  assert.equal(calls,before+1);assert.equal(records.at(-1)?.code,"BODY_LIMIT");
});

test("source abort, HTTP status and pacing time remain distinct in diagnostics",async()=>{
  const records:CollectorRequestDiagnostic[]=[];let now=0,sends=0;
  const abort=new AbortController();
  const network=requestFetcher({signal:abort.signal,onDiagnostic:r=>records.push(r),io:{...quietIO,now:()=>now,
    reserve:async()=>100, pause:async ms=>{now+=ms;},
    send:async()=>{now+=20;sends++;return new Response(null,{status:503});}}});
  const send=network.forSource("see","test");
  await send(sourceListUrl("see"));
  assert.equal(records[0].status,503);assert.equal(records[0].elapsed_ms,120);assert.equal(records[0].request_ms,20);
  assert.equal(records[0].code,"HTTP_SERVER_ERROR");
  abort.abort();
  await assert.rejects(send(sourceListUrl("see")));
  assert.equal(sends,1);assert.equal(records.at(-1)?.code,"COLLECTOR_DEADLINE");
});

test("state failures during pacing or Retry-After registration stop without another send",async()=>{
  for(const at of ["ready","postpone"]){
    let calls=0;const records:CollectorRequestDiagnostic[]=[];
    const network=requestFetcher({onDiagnostic:r=>records.push(r),io:{...quietIO,
      ready:async()=>{if(at==="ready")throw new Error(secret);return 0;},
      postpone:async()=>{throw new Error(secret);},
      send:async()=>{calls++;return new Response(null,{status:503,headers:{"retry-after":"5"}});}}});
    await assert.rejects(fetchHtml(sourceListUrl("cse"),{fetcher:network.forSource("cse","test"),
      retryPolicy:policy([],network.signalForSource("cse","test"))}));
    assert.equal(calls,at==="ready"?0:1);
    assert.equal(records.at(-1)?.code,"COLLECTION_STATE_FAILED");
    assert.equal(records.at(-1)?.status,at==="ready"?null:503);
  }
});

test("scheduled network clock starts after host pacing; source deadline still prevents a send",async()=>{
  let sends=0;const records:CollectorRequestDiagnostic[]=[];
  const network=requestFetcher({sourceTimeoutMs:1000,requestTimeoutMs:10,onDiagnostic:r=>records.push(r),io:{...quietIO,
    pause:async()=>{await new Promise(resolve=>setTimeout(resolve,30));},
    send:async(_input,init)=>{init?.signal?.throwIfAborted();sends++;return new Response("ok");}}});
  assert.equal(await fetchHtml(sourceListUrl("see"),{timeoutMs:5,fetcher:network.forSource("see","test"),
    retryPolicy:{...policy([],network.signalForSource("see","test")),timeoutManagedByFetcher:true}}),"ok");
  assert.equal(sends,1);assert.ok(records[0].elapsed_ms>=25);
  const expired=requestFetcher({sourceTimeoutMs:1,onDiagnostic:r=>records.push(r),io:{...quietIO,
    pause:async(_ms,signal)=>{await new Promise(resolve=>setTimeout(resolve,10));signal.throwIfAborted();},
    send:async()=>{sends++;return new Response("unexpected");}}});
  await assert.rejects(fetchHtml(sourceListUrl("see"),{fetcher:expired.forSource("see","test"),
    retryPolicy:policy([],expired.signalForSource("see","test"))}));
  assert.equal(sends,1);assert.equal(records.at(-1)?.code,"COLLECTOR_DEADLINE");
});

test("real collector recovers without re-fetching successful sources and preserves IDs and first seen",async()=>{
  await memoryDatabase(["cse","see"]);
  const seen:string[]=[];const waits:number[]=[];let fail=true;
  try{
    const collect=()=>runScrape({sourceIds:["cse","see"],concurrentHosts:true,delayMs:0,
      sourceFetcher:(id)=>async()=>{seen.push(id);if(id==="cse"&&fail&&seen.filter(s=>s==="cse").length<3)throw connectError();
        return new Response(fixtureHtml(SOURCES.find(s=>s.id===id)!));},
      retryPolicy:()=>policy(waits),lifecycle:{start:async()=> "fixture",finish:async()=>{}},
    });
    const result=await collect();
    assert.equal(result.status,"success");assert.equal(result.succeeded,2);assert.equal(result.totalNew,2);
    assert.equal(seen.filter(s=>s==="cse").length,3);assert.equal(seen.filter(s=>s==="see").length,1);
    const first=await getNotices({limit:20});
    assert.equal(first.length,2);assert.ok(first.every(n=>typeof n.first_seen_ms==="number"&&n.first_seen_ms>0));
    fail=false;await collect();
    const second=await getNotices({limit:20});
    assert.deepEqual(second.map(n=>[n.id,n.first_seen_ms]),first.map(n=>[n.id,n.first_seen_ms]));
  }finally{await endDb();}
});

test("collector dispatcher is private and cleaned up even when collection fails",async()=>{
  const before=getGlobalDispatcher();let closed=0;
  for(const fail of [false,true]){
    const job=withCollectorTransport(async()=>{if(fail)throw new Error(secret);return 7;},
      ()=>({send:async()=>new Response("fixture"),close:async()=>{closed++;}}));
    if(fail)await assert.rejects(job);else assert.equal(await job,7);
  }
  const real=createCollectorTransport();await real.close();
  assert.equal(closed,2);assert.equal(getGlobalDispatcher(),before);
});

test("one stalled host cannot block other hosts; sources on the same host remain serial",async()=>{
  await memoryDatabase(["knu-main","knu-haksa","see"]);
  const events:string[]=[];
  let release!:()=>void,otherFinished!:()=>void;
  const stalled=new Promise<void>(resolve=>{release=resolve;});
  const other=new Promise<void>(resolve=>{otherFinished=resolve;});
  try {
    const running=runScrape({sourceIds:["knu-main","knu-haksa","see"],concurrentHosts:true,delayMs:0,
      sourceFetcher:id=>async()=>{
        events.push("fetch:"+id);
        if(id==="knu-main")await stalled;
        return new Response(fixtureHtml(SOURCES.find(s=>s.id===id)!));
      },lifecycle:{start:async id=>id,finish:async id=>{events.push("finish:"+id);if(id==="see")otherFinished();}},
    });
    await other;
    assert.ok(!events.includes("fetch:knu-haksa"));
    assert.ok(!events.includes("finish:knu-main"));
    release();
    const result=await running;
    assert.equal(result.status,"success");
    assert.ok(events.indexOf("fetch:knu-haksa")>events.indexOf("finish:knu-main"));
    assert.deepEqual(result.results.map(r=>r.source),["knu-main","knu-haksa","see"]);
  }finally{release();await endDb();}
});

test("source diagnostics distinguish successful HTTP with empty/broken parsing from download failures",async()=>{
  await memoryDatabase(["cse"]);
  const original=ADAPTERS.gnuboard.fetchList,records:unknown[]=[];
  try {
    const options={sourceId:"cse",delayMs:0,onSourceFailure:(record:unknown)=>records.push(record)};
    ADAPTERS.gnuboard.fetchList=async()=>{throw new Error(secret);};
    assert.equal((await runScrape(options)).status,"failed");
    assert.deepEqual(records.pop(),{source:"cse",phase:"parse",code:"SOURCE_PARSE_FAILED"});
    ADAPTERS.gnuboard.fetchList=async(_source,ctx)=>{await ctx.fetchHtml(sourceListUrl("cse"));return [];};
    assert.equal((await runScrape({...options,fetcher:async()=>new Response("<table></table>")})).status,"failed");
    assert.deepEqual(records.pop(),{source:"cse",phase:"parse",code:"SOURCE_EMPTY"});
    assert.equal(JSON.stringify(records).includes("synthetic"),false);
  } finally { ADAPTERS.gnuboard.fetchList=original;await endDb(); }
});

test("collector connection can outlive the builtin ten-second limit while honoring cancellation",async()=>{
  // Loopback TLS handshake fixture: no school/site/DB traffic or TLS bypass.
  const sockets=new Set<net.Socket>();
  const server=net.createServer(socket=>{sockets.add(socket);socket.on("error",()=>{});socket.on("close",()=>sockets.delete(socket));});
  server.listen(0,"127.0.0.1");await once(server,"listening");
  const transport=createCollectorTransport(),started=Date.now();
  try{
    const port=(server.address() as net.AddressInfo).port;
    await assert.rejects(transport.send("https://127.0.0.1:"+port,{signal:AbortSignal.timeout(11000)}),{name:"TimeoutError"});
    assert.ok(Date.now()-started>=10500);
  }finally{
    await transport.close();for(const socket of sockets)socket.destroy();
    await new Promise<void>(resolve=>server.close(()=>resolve()));
  }
});
