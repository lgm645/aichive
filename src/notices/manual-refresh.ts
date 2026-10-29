import { requireAccount, type AccountClient } from "../auth/account";
import { noticeRPC } from "./read";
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
  const data=await noticeRPC(client,"get_manual_notice_sources",{p_scope:input.scope,p_source_id:input.source??null});
  if(!Array.isArray(data)||data.length>11)throw new NoticeError("unavailable");
  const ids=data.map(id=>opaqueId(id,128));
  if(new Set(ids).size!==ids.length)throw new NoticeError("unavailable");
  return ids;
}
