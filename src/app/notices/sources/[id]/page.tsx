import { FieldError } from "../../../../ui/form-feedback";
import { ExternalLinkIcon } from "../../../icons";
import { withListPage } from "../../../list-page";
import { BackToList, ContextLink as Link, ListContextField } from "../../../../ui/navigation-context";
import { AdminFields } from "../../../admin-fields";
import { publicFeed, sourceDetail } from "../../../../notices/read";
import { mySource } from "../../../../notices/subscriptions";
import { defaultNoticePageSize, noticePageSize, sourceStates } from "../../../../notices/public";
import { routeIdentifier, text } from "../../../../notices/validation";
import { noticePageContext } from "../../context";
import { Message, NoticeList, SubscriptionControl, messageCode, sourcePath, urlWith, type Search } from "../../shared";
import { NoticePageSizeForm, NoticePager } from "../../notice-feed";
import { PendingForm } from "../../pending-form";
import styles from "../../notices.module.css";
import { collectionHealth } from "../../../../notices/collection-health";
import { SourceHealth } from "../../collection-health";
import { ManualRefresh } from "../../manual-refresh";
import { manualRefreshAvailable } from "../../../../platform/notices/collector-config";

async function Source({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Search }) {
  const raw = await params, sp = await searchParams;
  try {
    const id = routeIdentifier(raw.id, 128);
    const { client, state } = await noticePageContext(), q = text(sp.q ?? "", 100, false);
    const limit = noticePageSize(sp.limit), path = sourcePath(id);
    const [source, feed] = await Promise.all([state === "active" ? mySource(client, id) : sourceDetail(client, id), publicFeed(client, { source: id, q, page: sp.page, limit })]);
    const management = state === "active" ? (source as Awaited<ReturnType<typeof mySource>>).management : undefined;
    const health = await collectionHealth(client, [id]);
    return <><BackToList fallback="/notices/sources" label="공지 목록으로 돌아가기"/><h1 className={styles.sourceTitle}>{source.display_name}</h1><div className={styles.meta}>{source.category} · {sourceStates[source.state]}</div><p className={styles.plain}>{source.description}</p><Message code={sp.message} />
      {source.public_url && <p><a className={styles.externalLink} href={source.public_url} target="_blank" rel="noopener noreferrer" aria-label="출처 홈페이지 새 탭에서 보기">출처 홈페이지<ExternalLinkIcon /></a></p>}<SubscriptionControl source={source} state={state} />
      {source.state !== "active" && <p>기존 공지는 계속 볼 수 있습니다. 신규 구독과 수집은 중단되어 있습니다.</p>}
      <SourceHealth source={source} health={health} />
      <h2>최근 공지</h2>
      <div className={styles.refreshBar}><ManualRefresh scope="source" source={id} active={state === "active"} available={source.state === "active" && manualRefreshAvailable()} /></div>
      <form key={q} method="get" action={path} aria-label="출처 공지 검색">
        <ListContextField/>
        {limit !== defaultNoticePageSize && <input type="hidden" name="limit" value={limit} />}
        <label>제목 검색<input type="search" name="q" maxLength={100} defaultValue={q} /></label><button type="submit">검색</button>
      </form>
      <NoticePageSizeForm path={path} filters={{ q }} limit={limit} />
      <NoticeList notices={feed.notices} />{!feed.notices.length && <p className={styles.empty}>{q ? <>조건에 맞는 공지가 없습니다. <Link href={urlWith(path, { limit })}>검색어 지우고 이 출처 공지 보기</Link></> : "아직 수집된 공지가 없습니다."}</p>}
      <NoticePager path={path} page={feed.page} hasMore={feed.has_more} filters={{ q }} limit={feed.page_size} visible={feed.notices.length} />
      {management && <section className={styles.panel} aria-label="출처 운영 관리"><h2>출처 운영 관리</h2><p>이름과 홈페이지 변경은 기존 구독을 유지합니다. 중단·종료해도 과거 공지를 보존합니다.</p>
        <PendingForm label="출처 정보 변경"><AdminFields context={management} /><input type="hidden" name="operation" value="source" /><input type="hidden" name="source_id" value={source.source_id} />
          <label>출처 이름<input name="display_name" required maxLength={120} defaultValue={source.display_name} /><FieldError name="display_name"/></label><label>홈페이지<input name="public_url" type="url" maxLength={2048} defaultValue={source.public_url ?? ""} /><FieldError name="public_url"/></label><label>분류<input name="category" required maxLength={80} defaultValue={source.category} /><FieldError name="category"/></label>
          <label>설명<textarea name="description" maxLength={300} defaultValue={source.description} /><FieldError name="description"/></label><label>상태<select name="state" defaultValue={source.state}>{Object.entries(sourceStates).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select><FieldError name="state"/></label><label>변경 사유<textarea name="reason" required maxLength={500} /><FieldError name="reason"/></label><button type="submit">출처 변경 저장</button></PendingForm><Link href="/notices/manage">출처 관리 목록</Link></section>}
    </>;
  } catch (error) { return <><h1>출처 상세</h1><Message code={messageCode(error)} /><BackToList fallback="/notices/sources"/></>; }
}

export const metadata = { title: "공지 출처 상세 · AICHIVE" };

export default withListPage(Source);
