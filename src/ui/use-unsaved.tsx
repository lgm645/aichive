"use client";
import { useEffect, useRef, useState } from "react";

export function useUnsavedChanges(dirty: boolean) {
  const [destination, setDestination] = useState("");
  const prompt = useRef<HTMLElement>(null), previous = useRef<HTMLAnchorElement | null>(null), approvedUntil = useRef(0);
  useEffect(() => { if (destination) prompt.current?.focus(); }, [destination]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { if (Date.now() > approvedUntil.current) event.preventDefault(); };
    const navigate = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !(event.target instanceof Element)) return;
      const link = event.target.closest<HTMLAnchorElement>("a[href]");
      if (!link || link.target === "_blank" || link.hasAttribute("download")) return;
      const url = new URL(link.href, location.href);
      if (url.origin !== location.origin || (url.pathname === location.pathname && url.search === location.search)) return;
      event.preventDefault(); event.stopPropagation(); previous.current = link; setDestination(url.href);
    };
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", navigate, true);
    return () => { window.removeEventListener("beforeunload", warn); document.removeEventListener("click", navigate, true); };
  }, [dirty]);
  return destination && dirty ? <section ref={prompt} className="navigationGuard formFeedback" role="region" aria-label="화면 이동 확인" tabIndex={-1}>
    <h2>저장하지 않은 변경사항이 있습니다</h2><p>이 화면을 나갈까요? 공개 등록이나 저장은 아직 완료되지 않았습니다.</p>
    <button type="button" onClick={() => { setDestination(""); previous.current?.focus(); }}>계속 편집</button>
    <button type="button" data-variant="secondary" onClick={() => { approvedUntil.current = Date.now() + 1000; location.assign(destination); }}>이동하기</button>
  </section> : null;
}
