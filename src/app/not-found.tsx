import Link from "next/link";
export default function NotFound() { return <main id="main-content" className="wrap"><h1>페이지를 찾을 수 없습니다</h1><p>주소가 바뀌었거나 더 이상 열 수 없는 페이지입니다.</p><p><Link href="/notices/all">전체 공지</Link> · <Link href="/qna">질문 목록</Link></p></main>; }

