"use client";
import { ResilientForm } from "../../ui/resilient-form";
export function PendingForm({ children, label, source }: { children: React.ReactNode; label: string; source?: string }) {
  return <ResilientForm method="post" action="/notices/actions" aria-label={label} data-source={source}
    confirmation={/취소/.test(label) ? "이 출처 요청을 취소할까요? 이미 결정된 지원 예정 상태는 유지됩니다." : /변경|운영|검토|기본/.test(label) ? "대상 출처와 변경 내용, 공개 처리 사유를 확인해 주세요." : undefined}>{children}</ResilientForm>;
}
