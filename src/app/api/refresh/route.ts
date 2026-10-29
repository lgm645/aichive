import { NextResponse,type NextRequest } from "next/server";
import { manualCollectorConfig } from "../../../platform/notices/collector-config";
import { AuthError } from "../../../auth/public";
import { NoticeError } from "../../../notices/public";
import { refreshRequest } from "../../../notices/refresh-request";

export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=240;
const cache={"Cache-Control":"private, no-store, max-age=0"};
function availability(){try{return manualCollectorConfig(process.env);}catch{return null;}}

// Read-only capability/health polling. GET, page navigation and F5 never collect.
export async function GET(request?:Request){
 const config=availability(),response:{ok:boolean;canRefresh:boolean;health?:unknown}={ok:true,canRefresh:!!config};
 const url=new URL(request?.url??"http://localhost/api/refresh"),ids=url.searchParams.getAll("source");
 if([...url.searchParams.keys()].some(k=>k!=="source")||ids.length>11)return NextResponse.json({ok:false,code:"invalid_input"},{status:400,headers:cache});
 if(config&&ids.length){
  try{
   const [{SOURCES},{collectionHealth},{authConfig},{createClient}]=await Promise.all([
    import("../../../sources/config"),import("../../../notices/collection-health"),import("../../../platform/auth/config"),import("@supabase/supabase-js")]);
   if(ids.some(id=>!SOURCES.some(s=>s.id===id&&s.enabled)))return NextResponse.json({ok:false,code:"invalid_input"},{status:400,headers:cache});
   const auth=authConfig(process.env),client=createClient(auth.url,auth.publishableKey,{auth:{persistSession:false,autoRefreshToken:false}});
   const health=await collectionHealth(client,ids);response.health=health?[...health.values()]:null;
  }catch{response.health=null;}
 }
 return NextResponse.json(response,{headers:cache});
}

export async function POST(request?:NextRequest){
 let cookies:NextResponse|undefined;
 const respond=(body:unknown,status=200)=>{
  const response=NextResponse.json(body,{status,headers:cache});
  for(const cookie of cookies?.cookies.getAll()??[])response.cookies.set(cookie);
  return response;
 };
 const config=availability();
 if(!config)return respond({ok:false,code:"manual_unavailable"},503);
 if(!request)return respond({ok:false,code:"invalid_input"},400);
 try{
  const [{routeAuth},{sameOriginMutation},{requireAccount},{refreshSources},{manualCollection}]=await Promise.all([
   import("../../auth/context"),import("../../../auth/validation"),import("../../../auth/account"),
   import("../../../notices/manual-refresh"),import("../../../sources/manual-collection")]);
  cookies=new NextResponse(null);const {config:auth,client}=routeAuth(request,cookies);
  sameOriginMutation(request.headers.get("origin"),auth.origin);await requireAccount(client);
  const selection=await refreshRequest(request),ids=await refreshSources(client,selection);
  const report=await manualCollection(config,ids);
  const skipped=report.results.filter(r=>r.status==="skipped").length;
  const response=respond({ok:report.status!=="failed",state:report.status,succeeded:report.succeeded,failed:report.failed,skipped,totalNew:report.totalNew,failures:report.failures,
   results:report.results.map(r=>({source:r.source,status:r.status,inserted:r.inserted??0,updated:r.updated??0,
    ...(r.reason?{reason:r.reason}:{}),...(r.error?{error:r.error}:{})}))},report.status==="failed"?502:200);
  if(skipped)response.headers.set("Retry-After","5");
  return response;
 }catch(error){
  const code=error instanceof AuthError||error instanceof NoticeError?error.code:"unavailable";
  return respond({ok:false,code},code==="unauthenticated"?401:code==="forbidden"||code==="withdrawn"?403:code==="invalid_input"?400:503);
 }
}
