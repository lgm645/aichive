"use client";
import { useListContext } from "../../ui/navigation-context";
import { withListContext } from "../../ui/list-context";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Message } from "./message";
import styles from "./notices.module.css";

const subscriptionErrors = new Set(["invalid_input", "not_found", "unauthenticated", "withdrawn", "forbidden", "rate_limited"]);

export function SubscriptionForm({ sourceId, sourceName, initiallySubscribed, canSubscribe }: {
  sourceId: string; sourceName: string; initiallySubscribed: boolean; canSubscribe: boolean;
}) {
  const router = useRouter();
  const returnTo=useListContext();
  const [serverSubscribed, setServerSubscribed] = useState(initiallySubscribed);
  const [subscribed, setSubscribed] = useState(initiallySubscribed);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const inFlight = useRef<AbortController | null>(null);

  // Refreshes can bring changes made elsewhere while retaining this component.
  if (serverSubscribed !== initiallySubscribed) {
    setServerSubscribed(initiallySubscribed);
    setSubscribed(initiallySubscribed);
  }
  useEffect(() => () => {
    inFlight.current?.abort();
    inFlight.current = null;
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    const controller = new AbortController();
    inFlight.current = controller;
    const desired = !subscribed;
    setPending(true);
    setMessage("");
    const timeout = setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch("/notices/actions", {
        method: "POST", credentials: "same-origin", redirect: "error",
        headers: { Accept: "application/json" },
        body: new URLSearchParams({ operation: desired ? "subscribe" : "unsubscribe", source_id: sourceId }),
        signal: controller.signal,
      });
      const result = await response.json();
      if (inFlight.current !== controller) return;
      if (!response.ok) {
        setMessage(subscriptionErrors.has(result?.message) ? result.message : "subscription_failed");
        return;
      }
      const success = desired ? "subscribed" : "unsubscribed";
      if (result?.subscribed !== desired || result?.message !== success) throw new Error("Invalid subscription response");
      setSubscribed(result.subscribed);
      setMessage(success);
      // Refresh server components and the router cache without changing URL/scroll.
      router.refresh();
    } catch {
      if (inFlight.current === controller) setMessage("subscription_failed");
    } finally {
      clearTimeout(timeout);
      if (inFlight.current === controller) {
        inFlight.current = null;
        setPending(false);
      }
    }
  }

  return <>
    {subscribed || canSubscribe ? <form method="post" action={withListContext("/notices/actions",returnTo)} aria-label={`${sourceName} 구독 변경`} data-source={sourceId} aria-busy={pending} onSubmit={submit}>
      <input type="hidden" name="operation" value={subscribed ? "unsubscribe" : "subscribe"} />
      <input type="hidden" name="source_id" value={sourceId} />
      <button type="submit" disabled={pending} data-variant={subscribed ? "secondary" : undefined}>{pending ? "저장 중…" : subscribed ? "구독 해제" : "구독하기"}</button>
      <span className={styles.muted}>{subscribed ? "구독 중" : "구독 안 함"}</span>
    </form> : <p className={styles.muted}>현재 신규 구독을 받지 않습니다.</p>}
    <div role="status" aria-live="polite" aria-atomic="true">{pending ? <p>구독 변경을 저장하고 있습니다.</p> : <Message code={message} />}</div>
  </>;
}
