"use client";
import { useEffect } from "react";

type Kind = "notice" | "question";
type Item = { kind: Kind; id: string; at: number; badge: HTMLElement | null };
const windowMs = 48 * 60 * 60 * 1000;
const storageKey = "aichive-activity-guest-v1";
const key = (kind: Kind, id: string) => `${kind}:${id}`;

function guestReads(): Record<string, number> {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(storageKey) ?? "{}");
    return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, number> : {};
  } catch { return {}; }
}

function request(body: object, keepalive = false) {
  return fetch("/api/activity", { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body), keepalive, cache: "no-store" });
}

export function ActivityController() {
  useEffect(() => {
    let stopped = false, signature = "", timer: ReturnType<typeof setTimeout> | undefined, sequence = 0, mode: "unknown" | "guest" | "account" = "unknown";
    let read = new Set<string>();
    const opened = new Set<string>(), confirmed = new Map<string, number>();
    const optimistic = new Map<string, { kind: Kind; id: string; at: number }>();
    const recent = (at: number) => at <= Date.now() && at > Date.now() - windowMs;
    function extract(element: HTMLElement): Item | null {
      const { freshKind: kind, freshId: id, freshAt } = element.dataset;
      if ((kind !== "notice" && kind !== "question") || !id || !freshAt) return null;
      return { kind, id, at: Date.parse(freshAt), badge: element.querySelector("[data-fresh-badge]") };
    }
    function items() {
      return Array.from(document.querySelectorAll<HTMLElement>("[data-fresh-kind]"), extract)
        .filter((item): item is Item => item !== null);
    }
    function paint() {
      const guest = mode === "guest" ? guestReads() : {};
      for (const item of items()) {
        const itemKey = key(item.kind, item.id);
        if (item.badge) item.badge.hidden = mode === "unknown" || !recent(item.at) || optimistic.has(itemKey) ||
          read.has(itemKey) || (confirmed.get(itemKey) ?? 0) > Date.now() || (mode === "guest" && Number(guest[itemKey]) > Date.now());
      }
    }
    async function mark(item: Pick<Item, "kind" | "id" | "at">) {
      if (!recent(item.at)) return;
      const itemKey = key(item.kind, item.id);
      optimistic.set(itemKey, item);
      paint();
      try {
        const response = await request({ operation: "read", kind: item.kind, id: item.id }, true);
        if (stopped) return;
        if (response.ok) {
          confirmed.set(itemKey, item.at + windowMs);
          optimistic.delete(itemKey);
        } else if (response.status === 401) {
          mode = "guest";
          const entries = Object.entries({ ...guestReads(), [itemKey]: item.at + windowMs })
            .filter(([, expiry]) => Number(expiry) > Date.now()).sort((a, b) => b[1] - a[1]).slice(0, 1000);
          try { localStorage.setItem(storageKey, JSON.stringify(Object.fromEntries(entries))); } catch { /* Browser storage is optional. */ }
          optimistic.delete(itemKey);
        }
      } catch { /* Keep this view read. Focus rechecks the server. */ }
      paint();
    }
    async function scan(force = false) {
      const all = items();
      for (const element of document.querySelectorAll<HTMLElement>("[data-mark-open]")) {
        const item = extract(element);
        if (!item) continue;
        const itemKey = key(item.kind, item.id);
        if (!opened.has(itemKey)) { opened.add(itemKey); void mark(item); }
      }
      paint();
      const current = all.filter(item => item.badge && recent(item.at)).slice(0, 100);
      const next = JSON.stringify(current.map(item => key(item.kind, item.id)));
      if (!force && signature === next) return;
      signature = next;
      const version = ++sequence;
      if (!current.length) return;
      try {
        const response = await request({ operation: "reads", notices: current.filter(i => i.kind === "notice").map(i => i.id),
          questions: current.filter(i => i.kind === "question").map(i => i.id) });
        if (stopped || version !== sequence) return;
        if (response.status === 401) { mode = "guest"; read = new Set(); }
        else if (response.ok) {
          const rows: { kind: Kind; id: string }[] = await response.json();
          if (stopped || version !== sequence || !Array.isArray(rows)) return;
          mode = "account";
          for (const item of current) read.delete(key(item.kind, item.id));
          for (const item of rows) read.add(key(item.kind, item.id));
        } else { mode = "unknown"; }
      } catch { if (version === sequence) mode = "unknown"; }
      if (!stopped) paint();
    }
    function schedule() {
      clearTimeout(timer);
      timer = setTimeout(() => { void scan(); }, 40);
    }
    function onOpen(event: MouseEvent) {
      if ((event.type === "auxclick" && event.button !== 1) || !(event.target instanceof Element)) return;
      const link = event.target.closest("a[data-mark-link]");
      const parent = link?.closest<HTMLElement>("[data-fresh-kind]");
      const item = parent && extract(parent);
      if (item) void mark(item);
    }
    function onFocus() {
      for (const [itemKey, item] of optimistic) {
        if (recent(item.at)) void mark(item); else optimistic.delete(itemKey);
      }
      for (const [itemKey, expires] of confirmed) if (expires <= Date.now()) confirmed.delete(itemKey);
      void scan(true);
    }
    const observer = new MutationObserver(schedule);
    observer.observe(document.body, { subtree: true, childList: true });
    const clock = setInterval(paint, 30000);
    document.addEventListener("click", onOpen);
    document.addEventListener("auxclick", onOpen);
    window.addEventListener("focus", onFocus);
    window.addEventListener("storage", paint);
    void scan();
    return () => {
      stopped = true;
      clearTimeout(timer);
      clearInterval(clock);
      observer.disconnect();
      document.removeEventListener("click", onOpen);
      document.removeEventListener("auxclick", onOpen);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("storage", paint);
    };
  }, []);
  return null;
}
