"use client";
import Link from "next/link";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <main id="main-content" className="wrap"><h1>화면을 불러오지 못했습니다</h1><p>일시적인 연결 문제일 수 있습니다. 다시 시도하거나 공지 목록으로 이동해 주세요.</p><button type="button" onClick={reset}>다시 시도</button><p><Link href="/notices/all">전체 공지 보기</Link></p></main>;
}

