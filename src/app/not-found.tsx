import Link from "next/link";
export default function NotFound() { return <main id="main-content" className="wrap pageState"><h1>페이지를 찾을 수 없습니다</h1><p>주소가 맞는지 확인해 주세요. 공지나 질문 목록에서 원하는 내용을 다시 찾을 수 있습니다.</p><nav className="pageStateActions" aria-label="다른 화면으로 이동"><Link href="/notices/all">전체 공지 보기</Link><Link href="/qna">질문 목록 보기</Link><Link href="/timetable">시간표 열기</Link></nav></main>; }

