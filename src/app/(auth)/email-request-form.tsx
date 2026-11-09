"use client";

import type { ReactNode } from "react";
import { returnPath } from "../../auth/validation";
import { ResilientForm } from "../../ui/resilient-form";

const mailFeedback = {
  signup: {
    pendingMessage: "가입 확인 이메일을 요청하는 중입니다. 잠시 기다려 주세요.",
    errorTitle: "가입 확인 이메일을 요청하지 못했습니다",
  },
  resend_signup: {
    pendingMessage: "가입 확인 이메일을 다시 요청하는 중입니다. 잠시 기다려 주세요.",
    errorTitle: "가입 확인 이메일을 다시 요청하지 못했습니다",
  },
  recovery: {
    pendingMessage: "비밀번호 재설정 이메일을 요청하는 중입니다. 잠시 기다려 주세요.",
    errorTitle: "비밀번호 재설정 이메일을 요청하지 못했습니다",
  },
};

export function EmailRequestForm({ children, operation, label, next }: {
  children: ReactNode;
  operation: keyof typeof mailFeedback;
  label: string;
  next?: string;
}) {
  return <ResilientForm action={next ? "/auth/actions?next=" + encodeURIComponent(returnPath(next)) : "/auth/actions"} method="post" aria-label={label} {...mailFeedback[operation]}>
      <input type="hidden" name="operation" value={operation} />
      {children}
      <button type="submit">{label}</button>
    </ResilientForm>;
}
