"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

// 사용자 수동 새로고침 버튼.
// - 마지막 새로고침으로부터 N분 경과 표시
// - 쿨다운(서버 강제) 동안은 "M분 후 가능"으로 비활성
// - 누르면 전체 소스 동시 수집 후 화면 갱신
type Status = { lastRefreshMs: number | null; cooldownMin: number; available: boolean };

export default function RefreshButton() {
  const router = useRouter();
  const [st, setSt] = useState<Status | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [, setTick] = useState(0);

  const loadStatus = useCallback(async () => {
    try {
      const r = await fetch("/api/refresh", { cache: "no-store" });
      const j = await r.json();
      setSt({ lastRefreshMs: j.lastRefreshMs ?? null, cooldownMin: Number(j.cooldownMin ?? 10), available: r.ok });
    } catch {
      setSt(previous => previous ? { ...previous, available: false } : { lastRefreshMs: null, cooldownMin: 10, available: false });
    }
  }, []);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  // 20초마다 경과/남은 시간 표시 갱신
  useEffect(() => {
    const id = setInterval(() => {
      setTick((t) => t + 1);
      void loadStatus(); // 일시적인 상태 조회 실패 뒤에도 버튼이 회복된다.
    }, 20_000);
    return () => clearInterval(id);
  }, [loadStatus]);

  const now = Date.now();
  const last = st?.lastRefreshMs ?? null;
  const cooldownMin = st?.cooldownMin ?? 10;
  const elapsedMin = last ? Math.floor((now - last) / 60_000) : null;
  const remainingSec = last ? Math.max(0, cooldownMin * 60 - Math.floor((now - last) / 1000)) : 0;
  const remainingMin = Math.max(1, Math.ceil(remainingSec / 60));
  const canRefresh = st?.available === true && remainingSec === 0;

  const onClick = async () => {
    if (busy || !canRefresh) return;
    setBusy(true);
    setMsg("수집 중…");
    try {
      const r = await fetch("/api/refresh", { method: "POST" });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.ok) {
        setMsg(`갱신 완료 · 신규 ${j.inserted ?? 0}건`);
        router.refresh();
        setTimeout(() => setMsg(null), 4000);
      } else if (j.status === "partial_failure") {
        setMsg(`일부 수집 실패 · 신규 ${j.inserted ?? 0}건`);
        router.refresh();
        setTimeout(() => setMsg(null), 4000);
      } else if (r.status === 503 && j.status === "failed" && Number.isSafeInteger(j.repairedDates) && j.repairedDates > 0) {
        const cacheFailed = Array.isArray(j.failures) && j.failures.includes("CACHE_REFRESH_FAILED");
        setMsg(`전체 수집 실패 · 기존 공지 날짜 ${j.repairedDates}건 보정${cacheFailed ? " · 화면 최신 상태 확인 불가" : ""}`);
        router.refresh();
        setTimeout(() => setMsg(null), 4000);
      } else if (j.status === "no_targets") {
        setMsg("수집 가능한 출처가 없습니다");
        setTimeout(() => setMsg(null), 4000);
      } else if (r.status === 429) {
        setMsg(`아직 쿨다운 · 약 ${Math.max(1, Math.ceil((j.remainingSec ?? 0) / 60))}분 후`);
        setTimeout(() => setMsg(null), 4000);
      } else {
        setMsg("새로고침 실패");
        setTimeout(() => setMsg(null), 4000);
      }
    } catch {
      setMsg("새로고침 실패");
      setTimeout(() => setMsg(null), 4000);
    } finally {
      await loadStatus(); // 실패한 시도도 기존 쿨다운을 유지한다.
      setBusy(false);
    }
  };

  const lastLabel =
    last == null ? "" : elapsedMin === 0 ? "방금 전 수집 시도" : `${elapsedMin}분 전 수집 시도`;

  return (
    <div className="refresh">
      <button className="refresh-btn" onClick={onClick} disabled={busy || !canRefresh}>
        {busy ? "⏳ 수집 중…" : !st ? "새로고침 상태 확인 중" : !st.available ? "새로고침 일시 불가" : canRefresh ? "🔄 지금 새로고침" : `🔄 ${remainingMin}분 후 가능`}
      </button>
      <span className="refresh-meta">{msg ?? lastLabel}</span>
    </div>
  );
}
