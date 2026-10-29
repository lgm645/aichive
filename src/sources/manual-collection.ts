import { beginCollectionAttempt,checkCollectionHealth,collectorDriver,finishCollectionAttempt,withDatabaseDriver } from "../lib/db";
import { SOURCES } from "./config";
import { runScrape,type CollectionReport } from "./run";
import { requestFetcher,type RequestFetchIO } from "./request-fetch";
import type { ManualCollectorConfig } from "../platform/notices/collector-config";

export async function manualCollection(config:ManualCollectorConfig,ids:readonly string[],io?:Partial<RequestFetchIO>):Promise<CollectionReport> {
  const sourceIds=SOURCES.filter(s=>s.enabled&&ids.includes(s.id)).map(s=>s.id);
  if(!sourceIds.length)return {trigger:"manual",dry:false,status:"no_targets",results:[],failures:[],totalNew:0,targets:0,succeeded:0,failed:0,rejectedFutureDates:0,repairedDates:0};
  const database=await collectorDriver(config.url,config.local);
  try{return await withDatabaseDriver(database,async()=>{
    const [identity]=await database.query(`select current_user='aichive_notice_manual' and not rolsuper and not rolbypassrls
      and not rolcreatedb and not rolcreaterole and not rolreplication and rolconnlimit between 1 and 12
      and pg_has_role(current_user,'aichive_notice_collect_haksa','MEMBER')
      and (select count(*) from pg_auth_members where member=r.oid)=1 as allowed from pg_roles r where rolname=current_user`);
    if(!identity?.allowed)throw new Error("MANUAL_COLLECTION_ROLE_INVALID");
    await checkCollectionHealth();
    const network=requestFetcher({io});
    return runScrape({sourceIds,trigger:"manual",concurrent:true,delayMs:0,fenceWrites:true,
      sourceFetcher:network.forSource,lifecycle:{start:beginCollectionAttempt,
        finish:(source,token,result)=>finishCollectionAttempt(source,token,result.status==="success"?null:result.error??"COLLECTION_HEALTH_FAILED")}});
  });}finally{await database.end();}
}
