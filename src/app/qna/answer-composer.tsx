"use client";

import { useRef, type ReactNode } from "react";
import { PencilIcon } from "../icons";
import styles from "./qna.module.css";

export function AnswerComposer({ children, openOnError }: { children: ReactNode; openOnError: boolean }) {
  const disclosure = useRef<HTMLDetailsElement>(null);
  return <div className={styles.composer}>
    <details ref={disclosure} open={openOnError}>
      <summary id="write-answer"><PencilIcon />답변을 입력해 주세요</summary>
      {children}
    </details>
    <a className={`${styles.button} ${styles.floatingAction}`} href="#write-answer" onClick={() => {
      if (!disclosure.current) return;
      disclosure.current.open = true;
      disclosure.current.querySelector("summary")?.focus({ preventScroll: true });
    }}><PencilIcon />나도 답변하기</a>
  </div>;
}
