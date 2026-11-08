"use client";
import NextLink from "next/link";
import { createContext, useContext, type ComponentProps, type ReactNode } from "react";
import { listContext, withListContext } from "./list-context";

const Context=createContext<string|undefined>(undefined);
export function ListContextProvider({value,children}:{value?:string;children:ReactNode}) {
  const inherited = useContext(Context);
  return <Context.Provider value={value ? listContext(value, "") || undefined : inherited}>{children}</Context.Provider>;
}
export function useListContext(){return useContext(Context);}
export function ContextLink({href,...props}:ComponentProps<typeof NextLink>){
  const context=useListContext();
  const detail = typeof href === "string" && /^\/(qna|notices|admin|account\/verification|account\/sanctions)(\/|\?|$)/.test(href) && !listContext(href, "");
  return <NextLink {...props} href={detail && typeof href === "string" ? withListContext(href, context) : href}/>;
}
export function BackToList({fallback,label="목록으로 돌아가기"}:{fallback:string;label?:string}){
  const context=useListContext();
  return <NextLink href={context||fallback}>{label}</NextLink>;
}
export function ListContextField(){const value=useListContext();return value?<input type="hidden" name="returnTo" value={value}/>:null;}
