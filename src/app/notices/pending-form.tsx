"use client";
import { useState } from "react";
export function PendingForm({ children, label, source }: { children: React.ReactNode; label: string; source?: string }) {
  const [pending, setPending] = useState(false);
  return <form method="post" action="/notices/actions" aria-label={label} data-source={source} aria-busy={pending} onSubmit={event => {
    if (pending) event.preventDefault(); else setPending(true);
  }}>{children}{pending && <p role="status">저장 중…</p>}</form>;
}
