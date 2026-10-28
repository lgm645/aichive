import Link from "next/link";
import { NoticeError } from "../../notices/public";
import { opaqueId, text } from "../../notices/validation";
import { listSources, publicFeed } from "../../notices/read";
import { myFeed } from "../../notices/feed";
import { noticePageContext } from "./context";
import { AccountPrompt, Message, messageCode, type Search } from "./shared";
import { TerminalHeader, TerminalNoticeTable, TerminalPagination } from "./terminal-feed";
import { collectionHealth } from "../../notices/collection-health";
import { CollectionStatus } from "./collection-health";

export async function FeedView({ searchParams, personal }: { searchParams: Search; personal: boolean }) {
  const params = await searchParams, path = personal ? "/notices" : "/notices/all", title = personal ? "내 공지" : "전체 공지";
  try {
    const { client, state } = await noticePageContext();
    if (personal && state !== "active") return <><h1>{title}</h1><Message code={params.message} /><AccountPrompt state={state} /></>;
    const source = params.source === undefined || params.source === "" ? "" : opaqueId(params.source, 128), category = text(params.category ?? "", 80, false), q = text(params.q ?? "", 100, false);
    const [data, catalog] = await Promise.all([personal ? myFeed(client, { source, category, q, page: params.page }) : publicFeed(client, { source, category, q, page: params.page }), listSources(client, { activeOnly: false })]);
    const filters = { source, category, q };
    const healthSources = source ? catalog.sources.filter(s => s.source_id === source) : catalog.sources;
    const health = await collectionHealth(client, healthSources.map(s => s.source_id));
    return <section data-design="datatable" className="dt" aria-label={`${title} 터미널`}>
      <TerminalHeader title={title} visible={data.notices.length} sourceCount={catalog.sources.length} categories={new Set(data.notices.map(notice => notice.category)).size} page={data.page} pageSize={data.page_size} />
      <Message code={params.message} />
      <CollectionStatus sources={healthSources} health={health} path={path} filters={{ ...filters, page: data.page }} />
      {!personal && state === "guest" && <AccountPrompt state={state} next="/notices" />}
      <form className="dt-cmd" method="get" action={path} aria-label="공지 검색">
        <span className="dt-prompt" aria-hidden="true">&gt;_</span>
        <input className="dt-search" name="q" type="search" maxLength={100} defaultValue={q} placeholder="제목 검색… (예: 장학)" aria-label="제목 검색" />
        <select className="dt-sel" name="source" defaultValue={source} aria-label="출처">
          <option value="">SRC · 전체 출처</option>
          {source && !catalog.sources.some(s => s.source_id === source) && <option value={source}>선택한 출처</option>}
          {catalog.sources.map(s => <option key={s.source_id} value={s.source_id}>{s.display_name}</option>)}
        </select>
        <input className="dt-sel" name="category" maxLength={80} defaultValue={category} placeholder="CAT · 분류 입력" aria-label="분류" />
        <button className="dt-run" type="submit">실행 ▸</button>
        <Link className="dt-reset" href={path}>초기화</Link>
      </form>
      <TerminalNoticeTable notices={data.notices} />
      {!data.notices.length && <div className="dt-empty"><span className="dt-noop">NO DATA</span>
        {personal && "has_subscriptions" in data && !data.has_subscriptions ? <span>구독한 출처가 없습니다. <Link href="/notices/sources">출처 선택하고 구독하기</Link> · <Link href="/notices/all">전체 공지 보기</Link></span>
          : <span>{source || category || q ? "조건에 맞는 공지가 없습니다." : personal ? "구독한 출처에 아직 공지가 없습니다." : "아직 수집된 공지가 없습니다."} <Link href={personal ? "/notices/sources?view=subscribed" : "/notices/sources"}>출처 확인하기</Link></span>}
      </div>}
      <TerminalPagination path={path} page={data.page} hasMore={data.has_more} filters={filters} visible={data.notices.length} />
    </section>;
  } catch (error) { return <><h1>{title}</h1><Message code={error instanceof NoticeError ? error.code : messageCode(error)} /><Link href={path}>다시 열기</Link> · <Link href="/notices/sources">출처 목록 보기</Link></>; }
}
