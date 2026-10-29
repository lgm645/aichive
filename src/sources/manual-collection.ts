import { beginCollectionAttempt,checkCollectionHealth,collectorDriver,finishCollectionAttempt,withDatabaseDriver } from "../lib/db";
import { SOURCES } from "./config";
import { runScrape,type CollectionReport } from "./run";
import { requestFetcher } from "./request-fetch";
import type { ManualCollectorConfig } from "../platform/notices/collector-config";

export async function manualCollection(config:ManualCollectorConfig,ids:readonly string[]):Promise<CollectionReport> {
  const sourceIds=SOURCES.filter(s=>s.enabled&&ids.includes(s.id)).map(s=>s.id);
  if(!sourceIds.length)return {trigger:"manual",dry:false,status:"no_targets",results:[],failures:[],totalNew:0,targets:0,succeeded:0,failed:0,rejectedFutureDates:0,repairedDates:0};
  const database=await collectorDriver(config.url,config.local);
  try{return await withDatabaseDriver(database,async()=>{
    const [identity]=await database.query(`select current_user='aichive_notice_manual' and not rolsuper and not rolbypassrls
      and not rolcreatedb and not rolcreaterole and not rolreplication as allowed from pg_roles where rolname=current_user`);
    if(!identity?.allowed)throw new Error("MANUAL_COLLECTION_ROLE_INVALID");
    await checkCollectionHealth();
    const network=requestFetcher();
    return runScrape({sourceIds,trigger:"manual",concurrent:true,delayMs:0,fenceWrites:true,
      sourceFetcher:network.forSource,lifecycle:{start:beginCollectionAttempt,
        finish:(source,token,result)=>finishCollectionAttempt(source,token,result.status==="success"?null:result.error??"COLLECTION_HEALTH_FAILED")}});
  });}finally{await database.end();}
}
