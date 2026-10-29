import { requireAccount, type AccountClient } from "../auth/account";
import { listSources } from "./read";
import { mySources } from "./subscriptions";
import { NoticeError } from "./public";
import { opaqueId,payload } from "./validation";

export interface RefreshSelection {scope:"all"|"mine"|"source";source?:string;}
export function refreshSelection(input:unknown):RefreshSelection {
  const value=payload(input,["scope","source"]);
  if(!["all","mine","source"].includes(String(value.scope)))throw new NoticeError("invalid_input");
  const source=value.source===undefined||value.source===""?undefined:opaqueId(value.source,128);
  if(value.scope==="source"&&!source)throw new NoticeError("invalid_input");
  return {scope:value.scope as RefreshSelection["scope"],...(source?{source}:{})};
}
export async function refreshSources(client:AccountClient,input:RefreshSelection):Promise<string[]> {
  await requireAccount(client);
  const found:string[]=[];
  for(let page=1;page<=200;page++){
    const data=input.scope==="mine"?await mySources(client,{page}):await listSources(client,{page,activeOnly:true});
    for(const source of data.sources)if(source.state==="active"&&(!input.source||source.source_id===input.source))found.push(source.source_id);
    if(!data.has_more)return [...new Set(found)];
  }
  throw new NoticeError("unavailable");
}
