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
  return <ResilientForm action={next ? "/auth/actions?next=" + encodeURIComponent(returnPath(next)) : "/auth/actions"} method="post">
      <input type="hidden" name="operation" value={operation} />
      {children}
      <button type="submit">{label}</button>
    </ResilientForm>;
}
