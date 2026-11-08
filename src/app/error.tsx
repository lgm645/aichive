"use client";
import Link from "next/link";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <main id="main-content" className="wrap pageState"><h1>화면을 불러오지 못했습니다</h1><p role="alert">잠시 후 다시 시도해 주세요. 다른 메뉴에서 공지나 질문을 확인할 수도 있습니다.</p><div className="pageStateActions"><button type="button" onClick={reset}>다시 시도</button><Link href="/notices/all">전체 공지 보기</Link><Link href="/qna">질문 목록 보기</Link></div></main>;
}

