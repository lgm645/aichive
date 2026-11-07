import assert from "node:assert/strict";
import test from "node:test";
import net from "node:net";
import { once } from "node:events";
import { getGlobalDispatcher } from "undici";
import { fetchHtml, waitForRetry, type FetchRetryPolicy } from "../../src/lib/http";
import { classifyHttpFailure } from "../../src/lib/http-failure";
import { requestFetcher, sourceListUrl, type CollectorRequestDiagnostic } from "../../src/sources/request-fetch";
import { runScrape } from "../../src/sources/run";
import { getNotices, endDb } from "../../src/lib/db";
import { SOURCES } from "../../src/sources/config";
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

test("real collector recovers without re-fetching successful sources and preserves IDs and first seen",async()=>{
  await memoryDatabase(["cse","see"]);
  const seen:string[]=[];const waits:number[]=[];let fail=true;
  try{
    const collect=()=>runScrape({sourceIds:["cse","see"],concurrent:true,delayMs:0,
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
