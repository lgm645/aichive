"use client";

import type { ReactNode } from "react";
import { returnPath } from "../../auth/validation";
import { ResilientForm } from "../../ui/resilient-form";

export function EmailRequestForm({ children, operation, label, next }: {
  children: ReactNode;
  operation: "signup" | "resend_signup" | "recovery";
  label: string;
  next?: string;
}) {
  return <ResilientForm action={next ? "/auth/actions?next=" + encodeURIComponent(returnPath(next)) : "/auth/actions"} method="post" aria-label={label} pendingMessage="확인 이메일을 요청하고 있습니다. 잠시 기다려 주세요." errorTitle="이메일을 요청하지 못했습니다">
      <input type="hidden" name="operation" value={operation} />
      {children}
      <button type="submit">{label}</button>
    </ResilientForm>;
}
