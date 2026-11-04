import { SOURCES } from "./config";
import { cmsListPage, maxListPages, numberedListUrl } from "./list-pagination";
import { reserveCollectionRequest, postponeCollectionHost, collectionRequestNotBefore } from "../lib/db";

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
export function requestFetcher(options:{timeoutMs?:number;signal?:AbortSignal;expandedSources?:readonly string[];io?:Partial<RequestFetchIO>}={}) {
  const deadline=AbortSignal.timeout(options.timeoutMs??180000);
  const batchSignal=options.signal?AbortSignal.any([deadline,options.signal]):deadline;
  const io:RequestFetchIO={send:fetch,reserve:reserveCollectionRequest,ready:collectionRequestNotBefore,postpone:postponeCollectionHost,now:Date.now,pause,...options.io};
  let total=0;
  const expanded=new Set(options.expandedSources);
  const totalLimit=3*(SOURCES.length+expanded.size*(maxListPages-1));
  const counts=new Map<string,Map<string,number>>();
  const forSource=(source:string,token:string):typeof fetch=>{
    const config=SOURCES.find(s=>s.id===source&&s.enabled);
    if(!config)throw new Error("COLLECTOR_SOURCE_INVALID");
    const pageLimit=expanded.has(source)?maxListPages:1;
    // Leave time to persist parsed pages before the four-minute write lease expires.
    const signal=pageLimit>1?AbortSignal.any([batchSignal,AbortSignal.timeout(180000)]):batchSignal;
    const numbered=new Set(Array.from({length:pageLimit},(_,i)=>numberedListUrl(config,i+1)));
    return async(input,init)=>{
      signal.throwIfAborted();
      if(typeof input!=="string"||(init?.method??"GET")!=="GET"||init?.body)throw new Error("COLLECTOR_HTTP_SCOPE_INVALID");
      if(!numbered.has(input)&&(pageLimit===1||cmsListPage(config,input)?.url!==input))throw new Error("COLLECTOR_HTTP_SCOPE_INVALID");
      const urls=counts.get(source)??new Map<string,number>();
      const count=(urls.get(input)??0)+1;
      if(total>=totalLimit||count>3||(count===1&&urls.size>=pageLimit))throw new Error("COLLECTOR_HTTP_LIMIT");
      total++;
      urls.set(input,count);
      counts.set(source,urls);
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
      const response=await io.send(input,{...init,redirect:"error",signal:init?.signal?AbortSignal.any([signal,init.signal]):signal});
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
    };
  };
  return {signal:batchSignal,forSource};
}
