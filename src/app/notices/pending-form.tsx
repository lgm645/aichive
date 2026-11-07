"use client";
import { ResilientForm } from "../../ui/resilient-form";
export function PendingForm({ children, label, source }: { children: React.ReactNode; label: string; source?: string }) {
  return <ResilientForm method="post" action="/notices/actions" aria-label={label} data-source={source}
    confirmation={/취소|변경|운영|검토|기본/.test(label) ? "대상과 변경 내용을 확인해 주세요. 출처 요청을 취소해도 이미 결정된 지원 예정 상태는 유지됩니다." : undefined}>{children}</ResilientForm>;
}
