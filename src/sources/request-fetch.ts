import { SOURCES } from "./config";
import { reserveCollectionRequest, postponeCollectionHost, collectionRequestNotBefore } from "../lib/db";

export function sourceListUrl(id: string): string {
  const source=SOURCES.find(s=>s.id===id&&s.enabled);
  if(!source) throw new Error("COLLECTOR_SOURCE_INVALID");
  const url=new URL(source.listUrl);
  if(source.platform==="knu-wbbs")url.searchParams.set("pageIndex","1");
  else if(source.platform!=="home-knu-cms")url.searchParams.set("page","1");
  return url.toString();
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
export function requestFetcher(options:{timeoutMs?:number;signal?:AbortSignal;io?:Partial<RequestFetchIO>}={}) {
  const deadline=AbortSignal.timeout(options.timeoutMs??180000);
  const signal=options.signal?AbortSignal.any([deadline,options.signal]):deadline;
  const io:RequestFetchIO={send:fetch,reserve:reserveCollectionRequest,ready:collectionRequestNotBefore,postpone:postponeCollectionHost,now:Date.now,pause,...options.io};
  let total=0;
  const counts=new Map<string,number>();
  return {signal,forSource:(source:string,token:string):typeof fetch=>async(input,init)=>{
    signal.throwIfAborted();
    const url=sourceListUrl(source);
    if(typeof input!=="string"||input!==url||(init?.method??"GET")!=="GET"||init?.body)throw new Error("COLLECTOR_HTTP_SCOPE_INVALID");
    const count=(counts.get(url)??0)+1;
    if(++total>33||count>3)throw new Error("COLLECTOR_HTTP_LIMIT");
    counts.set(url,count);
    const at=await io.reserve(source,token);
    signal.throwIfAborted();
    if(!Number.isFinite(at)||at-io.now()>180000)throw new Error("COLLECTOR_HOST_BUSY");
    await io.pause(Math.max(0,at-io.now()),signal);
    while (true) {
      signal.throwIfAborted();
      const blockedUntil = await io.ready(source, token);
      if (!Number.isFinite(blockedUntil) || blockedUntil-io.now()>180000) throw new Error("COLLECTOR_HOST_BUSY");
      if (blockedUntil<=io.now()) break;
      await io.pause(blockedUntil-io.now(),signal);
    }
    const response=await io.send(url,{...init,redirect:"error",signal:init?.signal?AbortSignal.any([signal,init.signal]):signal});
    if(response.status===429||response.status===503){
      const header=response.headers.get("retry-after");
      if(header){
        const numeric=Number(header),seconds=Number.isFinite(numeric)?Math.max(0,numeric):Math.max(0,(Date.parse(header)-io.now())/1000);
        if(Number.isFinite(seconds))await io.postpone(source,token,seconds);
      }
    }
    if(!response.ok){await response.body?.cancel();return new Response(null,{status:response.status,headers:response.headers});}
    const maxBytes=8*1024*1024;
    if(Number(response.headers.get("content-length"))>maxBytes){await response.body?.cancel();throw new Error("COLLECTOR_BODY_LIMIT");}
    const reader=response.body?.getReader(),chunks:Uint8Array[]=[];let size=0;
    if(reader)try{
      while(true){signal.throwIfAborted();const {done,value}=await reader.read();if(done)break;
        size+=value.byteLength;if(size>maxBytes)throw new Error("COLLECTOR_BODY_LIMIT");chunks.push(value);}
    }catch(error){await reader.cancel().catch(()=>undefined);throw error;}finally{reader.releaseLock();}
    signal.throwIfAborted();
    const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
    return new Response(bytes,{status:response.status,headers:response.headers});
  }};
}
