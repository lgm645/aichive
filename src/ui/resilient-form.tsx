"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type FormHTMLAttributes, type ReactNode } from "react";
import { actionResult, formErrors } from "./action-result";
import { clearDrafts } from "./draft-store";
import { useRouter } from "next/navigation";
import { useListContext } from "./navigation-context";
import { withListContext } from "./list-context";
import { FormFeedbackProvider, FieldErrorSummary, useFormFeedback } from "./form-feedback";

interface Props extends Omit<FormHTMLAttributes<HTMLFormElement>, "onSubmit" | "children"> {
  children: ReactNode;
  confirmation?: string;
  successMessage?: string;
  refreshOnSuccess?: boolean;
  pendingMessage?: string;
  errorTitle?: string;
}
const validationMessage = "아래 입력 항목을 확인한 뒤 다시 제출해 주세요.";

export function ResilientForm({ children, confirmation, successMessage, refreshOnSuccess = false, pendingMessage = "요청을 처리하고 있습니다. 잠시 기다려 주세요.", errorTitle = "처리하지 못했습니다", method = "post", ...props }: Props) {
  const router = useRouter();
  const listReturn=useListContext();
  const form = useRef<HTMLFormElement>(null), errorBox = useRef<HTMLDivElement>(null), confirmationBox = useRef<HTMLElement>(null), locked = useRef(false);
  const fields = useFormFeedback(form, children);
  const requestVersion = useRef(0);
  const activeAbort = useRef<AbortController | null>(null);
  const restoreControls = useRef<(() => void) | null>(null);
  const [pending, setPending] = useState(false), [error, setError] = useState(""), [notice, setNotice] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [confirmationAction, setConfirmationAction] = useState("확인하고 제출");
  const showError = error && (error !== validationMessage || Object.keys(fields.context).length > 0);
  const submitter = useRef<HTMLElement | null>(null), confirmed = useRef(false);
  const id = useId();
  useEffect(() => {
    const reset = (event: PageTransitionEvent) => {
      if (!event.persisted || !locked.current) return;
      const interrupted = activeAbort.current !== null;
      requestVersion.current++;
      activeAbort.current?.abort();
      activeAbort.current = null;
      restoreControls.current?.();
      restoreControls.current = null;
      locked.current = false;
      setPending(false);
      if (interrupted) setError(formErrors.unavailable);
    };
    window.addEventListener("pageshow", reset);
    return () => {window.removeEventListener("pageshow", reset);requestVersion.current++;activeAbort.current?.abort();restoreControls.current?.();};
  }, []);
  useEffect(() => { if (error) errorBox.current?.focus(); }, [error]);
  useEffect(() => { if (confirming) confirmationBox.current?.focus(); }, [confirming]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    if (method.toLowerCase() !== "post") return;
    event.preventDefault();
    if (locked.current) return;
    const target = event.currentTarget;
    if (!fields.validate()) {
      confirmed.current = false;
      setConfirming(false);
      setError(validationMessage);
      return;
    }
    const button = (event.nativeEvent as SubmitEvent).submitter;
    if (confirmation && !confirmed.current) {
      submitter.current = button;
      setConfirmationAction(button?.textContent?.trim() || "확인하고 제출");
      setConfirming(true); return;
    }
    confirmed.current = false; setConfirming(false);
    const action = new URL(target.action, location.origin);
    if (action.origin !== location.origin) { setError(formErrors.forbidden); return; }
    const body = new FormData(target, button);
    const operation = String(body.get("operation") ?? "");
    locked.current = true; setPending(true); setError(""); setNotice("");
    const controls = Array.from(target.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | HTMLButtonElement>("input,select,textarea,button[type=submit],button:not([type])"));
    const states = controls.map(element => element.disabled);
    controls.forEach(element => { element.disabled = true; });
    const version = ++requestVersion.current;
    const abort = new AbortController();
    activeAbort.current = abort;
    const timeout = setTimeout(() => abort.abort(), 30000);
    const restore = () => {
      clearTimeout(timeout);
      controls.forEach((element, index) => { element.disabled = states[index]; });
    };
    restoreControls.current = restore;
    let navigating = false;
    try {
      const encoded = target.enctype === "multipart/form-data" ? body : new URLSearchParams(Array.from(body).flatMap(([key, value]) => typeof value === "string" ? [[key, value]] : []));
      const response = await fetch(action, { method: "POST", body: encoded, headers: { "X-Aichive-UI": "resilient-form" }, credentials: "same-origin", redirect: "follow", signal: abort.signal });
      if(version!==requestVersion.current)return;
      const json = response.headers.get("Content-Type")?.includes("application/json");
      const payload = json ? await response.json() : null;
      if(version!==requestVersion.current)return;
      const destination = json && typeof payload?.destination === "string" ? payload.destination : !json && response.redirected ? response.url : "";
      if (!destination) { setError(formErrors.unavailable); return; }
      const result = actionResult(destination, location.origin);
      if (!response.ok || !result.ok) { const message=operation === "login" && result.code === "unauthenticated" ? "이메일과 비밀번호를 확인해 주세요. 입력한 내용은 유지됩니다." : formErrors[result.code] ?? formErrors.unavailable;fields.server(result.code,message);setError(message);return; }
      if (operation === "logout" || operation === "withdraw") clearDrafts();
      if (refreshOnSuccess) { setNotice(successMessage ?? "변경 사항을 저장했습니다."); router.refresh(); return; }
      // A full navigation clears stale authority snapshots and preserves native redirect behavior.
      const next = new URL(result.path, location.origin);
      if (next.hash && next.pathname === location.pathname && next.search === location.search) {
        history.replaceState(history.state, "", result.path);
        location.reload();
      } else location.assign(result.path);
      navigating = true;
      clearTimeout(timeout);
      activeAbort.current = null;
    } catch {
      if (version === requestVersion.current) setError(formErrors.unavailable);
    } finally {
      if (version === requestVersion.current && !navigating) {
        restore();
        restoreControls.current = null;
        activeAbort.current = null;
        locked.current = false;
        setPending(false);
      }
    }
  }
  return <FormFeedbackProvider value={fields.context}><form {...props} action={typeof props.action==="string"?withListContext(props.action,listReturn):props.action} ref={form} method={method} onSubmit={submit} aria-busy={pending} onInvalidCapture={event=>{confirmed.current=false;setConfirming(false);fields.invalid(event);setError(validationMessage);}} onInputCapture={fields.input}>
    {showError && <div id={fields.summaryId} ref={errorBox} className="formFeedback" role="alert" tabIndex={-1} aria-labelledby={id}>
      <strong id={id}>{error === validationMessage ? "입력 내용을 확인해 주세요" : errorTitle}</strong><p>{error}</p><FieldErrorSummary/>
      {error === formErrors.invalid_input && !Object.keys(fields.context).length && <button type="button" data-variant="secondary" onClick={() => form.current?.querySelector<HTMLElement>('input:not([type=hidden]):not([type=checkbox]),select,textarea')?.focus()}>입력 내용 확인</button>}
    </div>}
    {children}
    {confirming && <section ref={confirmationBox} className="formFeedback" role="group" aria-label="최종 확인" aria-describedby={id + "-confirmation"} tabIndex={-1} onKeyDown={event => { if (event.key === "Escape") { event.preventDefault(); setConfirming(false); submitter.current?.focus(); } }}>
      <strong>제출 전에 확인해 주세요</strong><p id={id + "-confirmation"}>{confirmation}</p>
      <button type="button" data-variant="secondary" onClick={() => { setConfirming(false); submitter.current?.focus(); }}>돌아가기</button>
      <button type="button" onClick={() => { confirmed.current = true; form.current?.requestSubmit(submitter.current instanceof HTMLButtonElement ? submitter.current : undefined); }}>{confirmationAction}</button>
    </section>}
  </form><p className="formStatus" role="status" aria-atomic="true">{pending ? pendingMessage : notice}</p></FormFeedbackProvider>;
}

