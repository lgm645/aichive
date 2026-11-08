"use client";
import { useId, useState, type ReactNode } from "react";
import { queueMatches, queueQuery } from "./queue-filter";
import NextLink from "next/link";
import { ListContextProvider } from "./navigation-context";
import { listLocation } from "./list-context";

export interface QueueEntry { id: string; text: string; status: string; content: ReactNode; }
export function QueueList({ label, groups, statuses, query = "", status = "", path, paging, statusLabel="상태" }: {
  label: string; groups: Array<{ title: string; empty: string; entries: QueueEntry[] }>;
  statuses: Record<string, string>; query?: string; status?: string;
  path:string; paging?:{page:number;hasMore:boolean};
  statusLabel?:string;
}) {
  const id=useId(), [keyword,setKeyword]=useState(queueQuery(query)), [selection,setSelection]=useState(Object.hasOwn(statuses,status)?status:"");
  const [draft,setDraft]=useState(queueQuery(query));
  const all=groups.flatMap(group=>group.entries), count=all.filter(item=>queueMatches(item.text,item.status,keyword,selection)).length;
  function apply(q: string, state: string) {
    setKeyword(q);setSelection(state);
    const url=new URL(location.href);
    if(q)url.searchParams.set("q",q);else url.searchParams.delete("q");
    if(state)url.searchParams.set("status",state);else url.searchParams.delete("status");
    history.replaceState(history.state,"",url.pathname+url.search+url.hash);
  }
  const current=listLocation(path,{q:keyword,status:selection,...(paging?{page:paging.page}:{})});
  return <ListContextProvider value={current}><section className="queueList" aria-label={label}>
    <form className="queueSearch" role="search" method="get" action={path} aria-label={label+" 검색"} onSubmit={event=>{event.preventDefault();apply(draft.trim(),selection);}}>
      {paging&&<input type="hidden" name="page" value={paging.page}/>}
      <label>불러온 목록 검색<input type="search" name="q" maxLength={120} value={draft} onChange={event=>setDraft(event.target.value)} aria-describedby={id+"-scope"} placeholder="이름, 식별자, 표시된 내용" /></label>
      <label>{statusLabel}<select name="status" value={selection} onChange={event=>apply(draft.trim(),event.target.value)}><option value="">전체</option>{Object.entries(statuses).map(([value,text])=><option key={value} value={value}>{text}</option>)}</select></label>
      <button type="submit">찾기</button><button type="button" data-variant="secondary" disabled={!keyword&&!selection&&!draft} onClick={()=>{setDraft("");apply("","");}}>조건 초기화</button>
    </form>
    <p id={id+"-scope"}>현재 불러온 {all.length}건 안에서 검색합니다. 다른 페이지의 항목은 포함하지 않습니다.</p>
    <p role="status" aria-atomic="true">{count}건 표시 / 불러온 {all.length}건</p>
    {!!all.length&&!count&&<p>조건에 맞는 항목이 없습니다. 조건을 초기화하거나 다른 페이지를 확인해 주세요.</p>}
    {groups.map(group=><section key={group.title} aria-label={group.title}><h2>{group.title}</h2>{!group.entries.length&&<p>{group.empty}</p>}
      {group.entries.map(item=><div key={item.id} hidden={!queueMatches(item.text,item.status,keyword,selection)}>{item.content}</div>)}
    </section>)}
    {paging&&<nav className="queuePaging" aria-label={label+" 페이지"}>{paging.page>1&&<NextLink href={listLocation(path,{q:keyword,status:selection,page:paging.page-1})}>이전 페이지</NextLink>}<span>{paging.page}페이지</span>{paging.hasMore&&paging.page<10000&&<NextLink href={listLocation(path,{q:keyword,status:selection,page:paging.page+1})}>다음 페이지</NextLink>}</nav>}
  </section></ListContextProvider>;
}
