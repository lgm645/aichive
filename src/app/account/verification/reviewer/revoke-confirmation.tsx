"use client";

import { useRef, type ReactNode } from "react";
import styles from "./reviewer.module.css";
import { ResilientForm } from "../../../../ui/resilient-form";

export function RevokeConfirmation({ backHref, inline, children }: { backHref: string; inline: boolean; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const content = <>
    <h2 id="revoke-confirmation-title">회원 인증을 취소할까요?</h2>
    <p>이 회원은 인증이 필요한 질문·답변 작성 등의 기능을 사용할 수 없게 됩니다.</p>
    <ResilientForm action="/account/verification/actions" method="post">
      {children}
      <div className={styles.revokeActions}>
        {inline ? <a className={styles.revokeTrigger} href={backHref}>돌아가기</a> :
          <button type="button" data-variant="secondary" ref={cancel} onClick={() => dialog.current?.close()}>돌아가기</button>}
        <button type="submit">회원 인증 취소</button>
      </div>
    </ResilientForm>
  </>;

  if (inline) return <section className={styles.confirmation} aria-labelledby="revoke-confirmation-title">{content}</section>;
  return <>
    <a className={styles.revokeTrigger} href={`${backHref}${backHref.includes("?")?"&":"?"}confirm=revoke`} aria-haspopup="dialog" onClick={event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !dialog.current?.showModal) return;
      event.preventDefault();
      dialog.current.showModal();
      cancel.current?.focus();
    }}>기존 회원 인증 취소</a>
    <dialog className={styles.confirmation} ref={dialog} aria-labelledby="revoke-confirmation-title">{content}</dialog>
  </>;
}
