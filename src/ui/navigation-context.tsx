"use client";
import NextLink from "next/link";
import { createContext, useContext, type ComponentProps, type ReactNode } from "react";
import { listContext, withListContext } from "./list-context";

const Context=createContext<string|undefined>(undefined);
export function ListContextProvider({value,children}:{value?:string;children:ReactNode}) {
  return <Context.Provider value={value?listContext(value,"")||undefined:undefined}>{children}</Context.Provider>;
}
export function useListContext(){return useContext(Context);}
export function ContextLink({href,...props}:ComponentProps<typeof NextLink>){
  const context=useListContext();
  return <NextLink {...props} href={typeof href==="string"&&!listContext(href,"")?withListContext(href,context):href}/>;
}
export function BackToList({fallback,label="목록으로 돌아가기"}:{fallback:string;label?:string}){
  const context=useListContext();
  return <NextLink href={context||fallback}>{label}</NextLink>;
}
export function ListContextField(){const value=useListContext();return value?<input type="hidden" name="returnTo" value={value}/>:null;}
