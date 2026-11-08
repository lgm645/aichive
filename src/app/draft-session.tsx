"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { syncDraftEpoch } from "../ui/draft-store";

export function DraftSession() {
  const router = useRouter();
  useEffect(() => {
    let epoch = syncDraftEpoch();
    function check() {
      const current = syncDraftEpoch();
      if (current === epoch) return;
      epoch = current;
      router.refresh();
    }
    window.addEventListener("focus", check);
    window.addEventListener("pageshow", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      window.removeEventListener("focus", check);
      window.removeEventListener("pageshow", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, [router]);
  return null;
}
