import Link from "next/link";
import { NoticeError } from "../../notices/public";
import { opaqueId, text } from "../../notices/validation";
import { listSources, publicFeed } from "../../notices/read";
import { myFeed } from "../../notices/feed";
import { noticePageContext } from "./context";
import { AccountPrompt, Message, NoticeList, Pagination, messageCode, type Search } from "./shared";
import styles from "./notices.module.css";

export async function FeedView({ searchParams, personal }: { searchParams: Search; personal: boolean }) {
  const params = await searchParams, path = personal ? "/notices" : "/notices/all", title = personal ? "내 공지" : "전체 공지";
  try {
    const { client, state } = await noticePageContext();
    if (personal && state !== "active") return <><h1>{title}</h1><Message code={params.message} /><AccountPrompt state={state} /></>;
    const source = params.source === undefined || params.source === "" ? "" : opaqueId(params.source, 128), category = text(params.category ?? "", 80, false), q = text(params.q ?? "", 100, false);
    const [data, catalog] = await Promise.all([personal ? myFeed(client, { source, category, q, page: params.page }) : publicFeed(client, { source, category, q, page: params.page }), listSources(client, { activeOnly: false })]);
    return <><h1>{title}</h1><p>{personal ? "내가 구독한 출처의 공지만 최신순으로 모았습니다." : "지원 출처의 공지를 누구나 탐색할 수 있습니다."}</p><Message code={params.message} />
      {!personal && state === "guest" && <AccountPrompt state={state} next="/notices" />}
      <form method="get" action={path} aria-label="공지 검색"><label>제목 검색<input name="q" type="search" maxLength={100} defaultValue={q} placeholder="한국어 제목 일부로 검색" /></label>
        <label>출처<select name="source" defaultValue={source}><option value="">전체 출처</option>{source && !catalog.sources.some(s => s.source_id === source) && <option value={source}>선택한 출처</option>}{catalog.sources.map(s => <option key={s.source_id} value={s.source_id}>{s.display_name}</option>)}</select></label>
        <label>분류<input name="category" maxLength={80} defaultValue={category} placeholder="예: 학사, 혜택" /></label><button type="submit">검색</button><Link href={path}>초기화</Link></form>
      <NoticeList notices={data.notices} />
      {!data.notices.length && <div className={styles.empty}>{personal && "has_subscriptions" in data && !data.has_subscriptions ? <><p>구독한 출처가 없습니다.</p><Link href="/notices/sources">출처 선택하고 구독하기</Link> · <Link href="/notices/all">전체 공지 보기</Link></>
        : <><p>{source || category || q ? "조건에 맞는 공지가 없습니다." : personal ? "구독한 출처에 아직 공지가 없습니다." : "아직 수집된 공지가 없습니다."}</p><Link href={personal ? "/notices/sources?view=subscribed" : "/notices/sources"}>출처 확인하기</Link></>}</div>}
      <Pagination path={path} page={data.page} has_more={data.has_more} filters={{ source, category, q }} /></>;
  } catch (error) { return <><h1>{title}</h1><Message code={error instanceof NoticeError ? error.code : messageCode(error)} /><Link href={path}>다시 열기</Link> · <Link href="/notices/sources">출처 목록 보기</Link></>; }
}
