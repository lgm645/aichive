import { databaseConfig } from "../../lib/db-config";

export interface ManualCollectorConfig {url:string;local:boolean;}
export function manualRefreshAvailable():boolean{try{return !!manualCollectorConfig(process.env);}catch{return false;}}
export function manualCollectorConfig(env:Readonly<Record<string,string|undefined>>):ManualCollectorConfig|null {
  if(env.AICHIVE_MANUAL_COLLECTION_ENABLED!=="true")return null;
  const config=databaseConfig({DB_DRIVER:"postgres",DATABASE_URL:env.AICHIVE_MANUAL_COLLECTOR_DATABASE_URL});
  if(config.kind!=="postgres")throw new Error("MANUAL_COLLECTION_UNAVAILABLE");
  const url=new URL(config.url),user=decodeURIComponent(url.username);
  if(!url.password||url.pathname!=="/postgres"||url.search||url.hash)throw new Error("MANUAL_COLLECTION_TARGET_INVALID");
  if(config.local){
    if(env.AICHIVE_MANUAL_COLLECTION_LOCAL!=="1"||url.port!=="54322"||user!=="aichive_notice_manual"||
      !/^http:\/\/(?:localhost|127\.0\.0\.1):54321\/?$/.test(env.NEXT_PUBLIC_SUPABASE_URL??""))throw new Error("MANUAL_COLLECTION_TARGET_INVALID");
  }else if(url.hostname!=="aws-0-ap-northeast-2.pooler.supabase.com"||!["5432","6543"].includes(url.port)||
    user!=="aichive_notice_manual.hxxlyxcgkioadpqzdgnj"||env.NEXT_PUBLIC_SUPABASE_URL!=="https://hxxlyxcgkioadpqzdgnj.supabase.co"){
    throw new Error("MANUAL_COLLECTION_TARGET_INVALID");
  }
  return {url:config.url,local:config.local};
}
