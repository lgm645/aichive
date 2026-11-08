import { listLocation, withListContext } from "../../../ui/list-context";
import Link from "next/link";
import { listSources } from "../../../notices/read";
import { myCatalog } from "../../../notices/subscriptions";
import { NoticeError, sourceStates } from "../../../notices/public";
import { noticePageContext } from "../context";
import { AccountPrompt, Message, Pagination, SubscriptionControl, sourcePath, messageCode, type Search } from "../shared";
import styles from "../notices.module.css";
import { collectionHealth } from "../../../notices/collection-health";
import { SourceHealth } from "../collection-health";

export default async function Sources({ searchParams }: { searchParams: Search }) {
  const params = await searchParams;
  try {
    const view = params.view ?? "active";
    if (typeof view !== "string" || !["active", "all", "subscribed"].includes(view)) throw new NoticeError("invalid_input");
    const { client, state } = await noticePageContext();
    if (view === "subscribed" && state !== "active") return <><h1>출처·구독 관리</h1><AccountPrompt state={state} next="/notices/sources" /></>;
    const data = state === "active" ? await myCatalog(client, { page: params.page, view }) : await listSources(client, { page: params.page, activeOnly: view === "active" });
    const health = await collectionHealth(client, data.sources.map(source => source.source_id));
    return <><h1>출처·구독 관리</h1><p>원하는 출처를 구독하면 내 공지에서 모아 볼 수 있습니다. 회원 인증 없이도 구독할 수 있습니다.</p><Message code={params.message} />
      <nav className={styles.nav} aria-label="출처 보기"><Link href="/notices/sources" aria-current={view === "active" ? "page" : undefined}>활성 출처</Link><Link href="/notices/sources?view=subscribed" aria-current={view === "subscribed" ? "page" : undefined}>내 구독</Link><Link href="/notices/sources?view=all" aria-current={view === "all" ? "page" : undefined}>전체·중단·지원 종료</Link></nav>
      {state !== "active" && <AccountPrompt state={state} next="/notices/sources" />}
      <section className={styles.grid} aria-label="출처 목록">{data.sources.map(source => <article className={styles.card} key={source.source_id}><div className={styles.meta}><span>{source.category}</span><span>{sourceStates[source.state]}</span></div><h2><Link href={withListContext(sourcePath(source.source_id),listLocation("/notices/sources",{view,page:data.page}))}>{source.display_name}</Link></h2><p className={styles.plain}>{source.description || "출처의 최근 공지와 원문을 확인하세요."}</p><SourceHealth source={source} health={health} /><SubscriptionControl source={source} state={state} /></article>)}</section>
      {!data.sources.length && <p className={styles.empty}>{view === "subscribed" ? "구독한 출처가 없습니다. 활성 출처에서 선택해주세요." : "표시할 출처가 없습니다."}</p>}
      <Pagination path="/notices/sources" page={data.page} has_more={data.has_more} filters={{ view }} /><p><Link href="/notices/requests">찾는 출처가 없나요? 출처 요청 현황 보기</Link></p></>;
  } catch (error) { return <><h1>출처·구독 관리</h1><Message code={messageCode(error)} /><Link href="/notices/sources">다시 열기</Link></>; }
}

export const metadata = { title: "공지 출처와 구독 · AICHIVE" };
