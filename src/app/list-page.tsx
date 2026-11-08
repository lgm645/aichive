import type { ReactNode } from "react";
import { ListContextProvider } from "../ui/navigation-context";
import { listContext } from "../ui/list-context";

// Page composition only: services and authentication do not receive navigation context.
export function withListPage<T extends { searchParams?: Promise<unknown> }>(Page:(props:T)=>Promise<ReactNode>){
  return async function ListPage(props:T){
    const query=await props.searchParams;
    const value=query&&typeof query==="object"&&"returnTo" in query?listContext(query.returnTo,""):undefined;
    return <ListContextProvider value={value||undefined}>{await Page(props)}</ListContextProvider>;
  };
}
