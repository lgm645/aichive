import { ReadFailure } from "../../../ui/read-failure";
import Link from "next/link";
import { AuthFrame } from "../../(auth)/form";
import { pageAuth } from "../../auth/context";
import { requireAccount } from "../../../auth/account";
import { operatorAudit } from "../../../admin/audit";
export const dynamic = "force-dynamic";
const labels = { initialize: "관리자 최초 등록", revoke: "관리 권한 회수", restore: "관리 권한 재부여" };
export default async function AdminHome({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  try {
    const client = await pageAuth(); await requireAccount(client);
    const data = await operatorAudit(client, (await searchParams).page);
    return <AuthFrame title="관리자 메뉴" signedIn wide>
      <p>처리할 업무를 선택하세요. 각 기능은 별도의 관리 권한을 확인합니다.</p>
      <nav aria-label="관리 기능"><ul>
        <li><Link href="/account/verification/reviewer">회원 인증 심사</Link></li>
        <li><Link href="/notices/manage">공지 출처 관리</Link></li>
        <li><Link href="/qna/moderation">Q&amp;A 신고 처리</Link></li>
        <li><Link href="/admin/account-sanctions">회원 경고·활동 제한</Link></li>
      </ul></nav>
      <h2>관리자 권한 변경 기록</h2>
      {!data.events.length && <p>표시할 기록이 없습니다.</p>}
      <ul>{data.events.map(e => <li key={e.event_id}>
        <time dateTime={e.occurred_at}>{new Date(e.occurred_at).toLocaleString("ko-KR", { timeZone: "Asia/Seoul" })}</time>
        {" · "}{labels[e.action]} · 권한 {e.changed_count}개 변경
      </li>)}</ul>
      <nav aria-label="기록 페이지">{data.page > 1 && <Link href={`/account/admin?page=${data.page - 1}`}>이전 기록</Link>}
        {data.events.length === 50 && data.page < 10000 && <Link href={`/account/admin?page=${data.page + 1}`}>다음 기록</Link>}</nav>
      <Link href="/account/profile">내 프로필</Link>
    </AuthFrame>;
  } catch (error) { return <AuthFrame title="관리자 메뉴"><ReadFailure error={error} listHref="/account/profile" retryHref="/account/admin"/></AuthFrame>; }
}

export const metadata = { title: "관리 기능 · AICHIVE" };
