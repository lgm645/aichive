"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { returnPath } from "../../auth/validation";

export function EmailRequestForm({ children, operation, label, next }: {
  children: ReactNode;
  operation: "signup" | "resend_signup" | "recovery";
  label: string;
  next?: string;
}) {
  const submitted = useRef(false);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    // A native POST replaces the document. Back/forward cache restores its state.
    const reset = (event: PageTransitionEvent) => {
      if (event.persisted) { submitted.current = false; setPending(false); }
    };
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  function submit(event: FormEvent<HTMLFormElement>) {
    if (submitted.current) { event.preventDefault(); return; }
    // Lock synchronously, including another submit before React renders disabled.
    submitted.current = true;
    setPending(true);
  }

  return <>
    <form action={next ? "/auth/actions?next=" + encodeURIComponent(returnPath(next)) : "/auth/actions"} method="post" onSubmit={submit} aria-busy={pending}>
      <input type="hidden" name="operation" value={operation} />
      {children}
      <button type="submit" disabled={pending}>{pending ? "요청 중…" : label}</button>
    </form>
    <p role="status" aria-atomic="true">{pending ? "서버 응답을 기다리고 있습니다." : ""}</p>
  </>;
}
