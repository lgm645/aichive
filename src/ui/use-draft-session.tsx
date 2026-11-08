"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { draftSessionEvent, syncDraftEpoch } from "./draft-store";

export function useDraftSession(scope: string | undefined) {
  const expected = useRef(scope?.startsWith("account:") ? scope.split(":")[2] ?? "" : undefined);
  const invalidated = useRef(false);
  const [ended, setEnded] = useState(false);
  const check = useCallback(() => {
    const current = syncDraftEpoch();
    expected.current ??= current;
    if (invalidated.current || current !== expected.current) {
      invalidated.current = true;
      setEnded(true);
      return false;
    }
    return true;
  }, []);
  useEffect(() => {
    check();
    window.addEventListener(draftSessionEvent, check);
    window.addEventListener("focus", check);
    window.addEventListener("pageshow", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      window.removeEventListener(draftSessionEvent, check);
      window.removeEventListener("focus", check);
      window.removeEventListener("pageshow", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, [check]);
  return { ended, check };
}

export function DraftSessionNotice() {
  return <section className="formFeedback" role="alert">
    <h2>로그인 상태가 변경되었습니다</h2>
    <p>현재 계정으로 편집하려면 화면을 다시 불러와 주세요.</p>
    <button type="button" onClick={() => location.reload()}>현재 상태 다시 불러오기</button>
  </section>;
}
