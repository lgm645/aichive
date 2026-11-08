import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
// Version-pinned OFL font; no external font request at build or runtime.
const suit = localFont({
  src: "./fonts/SUIT-Variable.woff2", weight: "100 900", style: "normal",
  variable: "--font-ko-sans", display: "swap", preload: true,
  fallback: ["Apple SD Gothic Neo", "Malgun Gothic", "sans-serif"],
});
import "./globals.css";
import { AccountEntry } from "./auth/entry";
import { ActivityController } from "./activity-controller";
import { DraftSession } from "./draft-session";

// 서버 함수 실행 리전(서울/icn1)은 vercel.json 의 "regions" 로 지정한다.
// (preferredRegion 라우트 설정은 Edge 런타임 전용 — 여기 nodejs 함수엔 무효)

export const metadata: Metadata = {
  title: "AICHIVE · 경북대학교 인공지능전공 공지와 Q&A",
  description: "학교 공지를 모아보고 관심 출처를 구독하세요. 경북대학교 인공지능전공 구성원의 질문과 답변을 함께 기록합니다.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <body className={suit.variable}><a className="skipLink" href="#main-content">본문으로 건너뛰기</a><AccountEntry />{children}<ActivityController /><DraftSession /></body>
    </html>
  );
}
