"use client";
import type { ReactNode } from "react";
export function RevealLink({ target, children }: { target: string; children: ReactNode }) {
  return <a href={"#" + target} onClick={() => {
    const input = document.getElementById(target);
    const details = input?.closest("details"); if (details) details.open = true;
    input?.focus();
  }}>{children}</a>;
}

