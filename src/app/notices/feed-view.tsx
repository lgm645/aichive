import { listLocation } from "../../ui/list-context";
import Link from "next/link";
import { NoticeError, noticePageSize } from "../../notices/public";
import { opaqueId, text } from "../../notices/validation";
import { listSources, publicFeed } from "../../notices/read";
import { myCatalog } from "../../notices/subscriptions";
import { myFeed } from "../../notices/feed";
import { noticePageContext } from "./context";
import { AccountPrompt, Message, messageCode, type Search } from "./shared";
import { NoticeFeedHeader, NoticeSearch, ReadableNoticeList, NoticePageSizeForm, NoticePager } from "./notice-feed";
import styles from "./notices.module.css";
import { collectionHealth } from "../../notices/collection-health";
import { CollectionStatus } from "./collection-health";
import { ManualRefresh } from "./manual-refresh";
import { manualRefreshAvailable } from "../../platform/notices/collector-config";

export async function FeedView({ searchParams, personal }: { searchParams: Search; personal: boolean }) {
  const params = await searchParams, path = personal ? "/notices" : "/notices/all", title = personal ? "내 공지" : "전체 공지";
  try {
    const { client, state } = await noticePageContext();
    if (personal && state !== "active") return <><h1>{title}</h1><Message code={params.message} /><AccountPrompt state={state} /></>;
    const source = params.source === undefined || params.source === "" ? "" : opaqueId(params.source, 128), category = text(params.category ?? "", 80, false), q = text(params.q ?? "", 100, false);
    const limit = noticePageSize(params.limit);
    const filters = { source, category, q };
    const input = { ...filters, page: params.page, limit };
    const [data, catalog, personalCatalog] = await Promise.all([(personal ? myFeed : publicFeed)(client, input), listSources(client, { activeOnly: false }), personal ? myCatalog(client, { view: "subscribed", page: 1 }).catch(() => null) : null]);
    const applicableSources = personal ? personalCatalog?.sources ?? [] : catalog.sources;
    const healthSources = source ? applicableSources.filter(s => s.source_id === source) : applicableSources;
    const health = personal && !personalCatalog ? null : await collectionHealth(client, healthSources.map(s => s.source_id));
    return <section className={styles.feed} aria-label={title}>
      <NoticeFeedHeader title={title} />
      <Message code={params.message} />
      <NoticeSearch path={path} sources={catalog.sources} {...filters} limit={limit} />
      <div className={styles.refreshBar}><ManualRefresh key={`${personal}:${source}`} scope={personal ? "mine" : source ? "source" : "all"} source={source || undefined} active={state === "active"} available={manualRefreshAvailable()} /></div>
      <CollectionStatus sources={healthSources} health={health} scopeLabel={source ? "선택한 출처 기준" : personal ? personalCatalog?.has_more ? "내 구독 출처 중 첫 50개 기준" : "내 구독 출처 기준" : catalog.has_more ? "등록 출처 중 첫 50개 기준" : "전체 등록 출처 기준"} />
      <ReadableNoticeList notices={data.notices} returnTo={listLocation(path,{...filters,page:data.page,limit})} />
      {!data.notices.length && <div className={styles.empty}>
        {personal && "has_subscriptions" in data && !data.has_subscriptions ? <span>구독한 출처가 없습니다. <Link href="/notices/sources">출처 선택하고 구독하기</Link> · <Link href="/notices/all">전체 공지 보기</Link></span>
          : <span>{source || category || q ? "조건에 맞는 공지가 없습니다." : personal ? "구독한 출처에 아직 공지가 없습니다." : "아직 수집된 공지가 없습니다."} <Link href={personal ? "/notices/sources?view=subscribed" : "/notices/sources"}>출처 확인하기</Link></span>}
      </div>}
      <NoticePageSizeForm path={path} filters={filters} limit={limit} />
      <NoticePager path={path} page={data.page} hasMore={data.has_more} filters={filters} limit={data.page_size} visible={data.notices.length} />
      {!personal && state === "guest" && <AccountPrompt state={state} next="/notices" compact />}
    </section>;
  } catch (error) { return <><h1>{title}</h1><Message code={error instanceof NoticeError ? error.code : messageCode(error)} /><Link href={path}>다시 열기</Link> · <Link href="/notices/sources">출처 목록 보기</Link></>; }
}
