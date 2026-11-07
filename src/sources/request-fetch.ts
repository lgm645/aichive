import { SOURCES } from "./config";
import { cmsListPage, maxListPages, numberedListUrl } from "./list-pagination";
import { reserveCollectionRequest, postponeCollectionHost, collectionRequestNotBefore } from "../lib/db";
import { classifyHttpFailure, CollectorHttpError, type HttpFailureCode } from "../lib/http-failure";

export interface CollectorRequestDiagnostic {
  source: string;
  page: number | null;
  offset: number | null;
  attempt: number;
  phase: "guard" | "reservation" | "pacing" | "response" | "body";
  code: HttpFailureCode | "OK";
  status: number | null;
  elapsed_ms: number;
  request_ms: number | null;
}

export function sourceListUrl(id: string): string {
  const source=SOURCES.find(s=>s.id===id&&s.enabled);
  if(!source) throw new Error("COLLECTOR_SOURCE_INVALID");
  return numberedListUrl(source,1);
}

export interface RequestFetchIO {
  send: typeof fetch;
  reserve(source:string,token:string):Promise<number>;
  ready(source:string,token:string):Promise<number>;
  postpone(source:string,token:string,seconds:number):Promise<void>;
  now():number;
  pause(ms:number,signal:AbortSignal):Promise<void>;
}
const pause:RequestFetchIO["pause"]=(ms,signal)=>new Promise((resolve,reject)=>{
  signal.throwIfAborted();
  const abort=()=>{clearTimeout(timer);reject(new Error("COLLECTOR_DEADLINE"));};
  const timer=setTimeout(()=>{signal.removeEventListener("abort",abort);resolve();},ms);
  signal.addEventListener("abort",abort,{once:true});
});
export function requestFetcher(options:{timeoutMs?:number;signal?:AbortSignal;expandedSources?:readonly string[];io?:Partial<RequestFetchIO>;
  sourceTimeoutMs?:number;requestTimeoutMs?:number;
  onDiagnostic?:(record:CollectorRequestDiagnostic)=>void}={}) {
  const deadline=AbortSignal.timeout(options.timeoutMs??180000);
  const batchSignal=options.signal?AbortSignal.any([deadline,options.signal]):deadline;
  const io:RequestFetchIO={send:fetch,reserve:reserveCollectionRequest,ready:collectionRequestNotBefore,postpone:postponeCollectionHost,now:Date.now,pause,...options.io};
  let total=0;
  const expanded=new Set(options.expandedSources);
  const totalLimit=3*(SOURCES.length+expanded.size*(maxListPages-1));
  const counts=new Map<string,Map<string,number>>();
  const sourceSignals=new Map<string,AbortSignal>();
  const forSource=(source:string,token:string):typeof fetch=>{
    const config=SOURCES.find(s=>s.id===source&&s.enabled);
    if(!config)throw new Error("COLLECTOR_SOURCE_INVALID");
    const pageLimit=expanded.has(source)?maxListPages:1;
    // Leave time to persist parsed pages before the four-minute write lease expires.
    const key=source+":"+token;
    const sourceTimeout=options.sourceTimeoutMs??(pageLimit>1?180000:undefined);
    const signal=sourceSignals.get(key)??(sourceTimeout===undefined?batchSignal:AbortSignal.any([batchSignal,AbortSignal.timeout(sourceTimeout)]));
    sourceSignals.set(key,signal);
    const numbered=new Set(Array.from({length:pageLimit},(_,i)=>numberedListUrl(config,i+1)));
    return async(input,init)=>{
      const started=io.now();
      let phase:CollectorRequestDiagnostic["phase"]="guard",attempt=0,page:number|null=null,offset:number|null=null;
      let requestStarted:number|undefined;
      let receivedStatus:number|null=null;
      const emit=(code:CollectorRequestDiagnostic["code"],status:number|null=null)=>{
        // No URL, token, message, response text or exception object is emitted.
        const elapsed=io.now()-started;
        try { options.onDiagnostic?.({source,page,offset,attempt,phase,code,status,
          elapsed_ms:Number.isFinite(elapsed)?Math.min(900000,Math.max(0,Math.round(elapsed))):0,
          request_ms:requestStarted===undefined?null:Math.min(900000,Math.max(0,Math.round(io.now()-requestStarted)))}); }
        catch { /* Diagnostic sinks must not turn a persisted source into failure. */ }
      };
      try {
      signal.throwIfAborted();
      if(typeof input!=="string"||(init?.method??"GET")!=="GET"||init?.body)throw new Error("COLLECTOR_HTTP_SCOPE_INVALID");
      if(!numbered.has(input)&&(pageLimit===1||cmsListPage(config,input)?.url!==input))throw new Error("COLLECTOR_HTTP_SCOPE_INVALID");
      if(config.platform==="home-knu-cms") { offset=cmsListPage(config,input)?.offset??0; }
      else {
        const query=new URL(input).searchParams;
        page=Number(query.get("btin.page")??query.get("pageIndex")??query.get("page")??1);
      }
      const urls=counts.get(source)??new Map<string,number>();
      const count=(urls.get(input)??0)+1;
      attempt=count;
      if(total>=totalLimit||count>3||(count===1&&urls.size>=pageLimit))throw new Error("COLLECTOR_HTTP_LIMIT");
      total++;
      urls.set(input,count);
      counts.set(source,urls);
      phase="reservation";
      const at=await io.reserve(source,token);
      signal.throwIfAborted();
      if(!Number.isFinite(at)||at-io.now()>180000)throw new Error("COLLECTOR_HOST_BUSY");
      phase="pacing";
      await io.pause(Math.max(0,at-io.now()),signal);
      while (true) {
        signal.throwIfAborted();
        phase="reservation";
        const blockedUntil = await io.ready(source, token);
        phase="pacing";
        if (!Number.isFinite(blockedUntil) || blockedUntil-io.now()>180000) throw new Error("COLLECTOR_HOST_BUSY");
        if (blockedUntil<=io.now()) break;
        await io.pause(blockedUntil-io.now(),signal);
      }
      phase="response";
      requestStarted=io.now();
      const networkSignal=options.requestTimeoutMs===undefined?signal:AbortSignal.any([signal,AbortSignal.timeout(options.requestTimeoutMs)]);
      const response=await io.send(input,{...init,redirect:"error",signal:init?.signal?AbortSignal.any([networkSignal,init.signal]):networkSignal});
      receivedStatus=response.status;
      if(response.status===429||response.status===503){
        const header=response.headers.get("retry-after");
        if(header){
          const numeric=Number(header),seconds=Number.isFinite(numeric)?Math.max(0,numeric):Math.max(0,(Date.parse(header)-io.now())/1000);
          if(Number.isFinite(seconds)){
            phase="reservation";
            await io.postpone(source,token,seconds);
            phase="response";
          }
        }
      }
      if(!response.ok){await response.body?.cancel();emit(classifyHttpFailure(null,response.status).code,response.status);
        return new Response(null,{status:response.status,headers:response.headers});}
      phase="body";
      const maxBytes=8*1024*1024;
      if(Number(response.headers.get("content-length"))>maxBytes){await response.body?.cancel();throw new Error("COLLECTOR_BODY_LIMIT");}
      const reader=response.body?.getReader(),chunks:Uint8Array[]=[];let size=0;
      if(reader)try{
        while(true){signal.throwIfAborted();const {done,value}=await reader.read();if(done)break;
          size+=value.byteLength;if(size>maxBytes)throw new Error("COLLECTOR_BODY_LIMIT");chunks.push(value);}
      }catch(error){await reader.cancel().catch(()=>undefined);throw error;}finally{reader.releaseLock();}
      signal.throwIfAborted();
      const bytes=new Uint8Array(size);let byteOffset=0;for(const chunk of chunks){bytes.set(chunk,byteOffset);byteOffset+=chunk.byteLength;}
      emit("OK",response.status);
      return new Response(bytes,{status:response.status,headers:response.headers});
      } catch(error) {
        if(!options.onDiagnostic)throw error;
        const classified=classifyHttpFailure(error);
        const failure=signal.aborted?{code:"COLLECTOR_DEADLINE" as const,retryable:false}
          :phase==="reservation"&&classified.code!=="HOST_BUSY"?{code:"COLLECTION_STATE_FAILED" as const,retryable:false}
          :classified;
        emit(failure.code,receivedStatus);
        throw new CollectorHttpError(failure);
      }
    };
  };
  return {signal:batchSignal,forSource,signalForSource:(source:string,token:string)=>{
    if(!sourceSignals.has(source+":"+token))forSource(source,token);
    return sourceSignals.get(source+":"+token)!;
  }};
}
