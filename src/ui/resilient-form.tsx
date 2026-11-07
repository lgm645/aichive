"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type FormHTMLAttributes, type ReactNode } from "react";
import { actionResult, formErrors } from "./action-result";
import { clearDrafts } from "./draft-store";
import { useRouter } from "next/navigation";
import { useListContext } from "./navigation-context";
import { withListContext } from "./list-context";

interface Props extends Omit<FormHTMLAttributes<HTMLFormElement>, "onSubmit" | "children"> {
  children: ReactNode;
  confirmation?: string;
  successMessage?: string;
  refreshOnSuccess?: boolean;
}
export function ResilientForm({ children, confirmation, successMessage, refreshOnSuccess = false, method = "post", ...props }: Props) {
  const router = useRouter();
  const listReturn=useListContext();
  const form = useRef<HTMLFormElement>(null), errorBox = useRef<HTMLDivElement>(null), confirmationBox = useRef<HTMLElement>(null), locked = useRef(false);
  const [pending, setPending] = useState(false), [error, setError] = useState(""), [notice, setNotice] = useState("");
  const [confirming, setConfirming] = useState(false);
  const submitter = useRef<HTMLElement | null>(null), confirmed = useRef(false);
  const id = useId();
  useEffect(() => {
    const reset = (event: PageTransitionEvent) => { if (event.persisted) { locked.current = false; setPending(false); } };
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);
  useEffect(() => { if (error) errorBox.current?.focus(); }, [error]);
  useEffect(() => { if (confirming) confirmationBox.current?.focus(); }, [confirming]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    if (method.toLowerCase() !== "post") return;
    event.preventDefault();
    if (locked.current) return;
    const target = event.currentTarget;
    const button = (event.nativeEvent as SubmitEvent).submitter;
    if (confirmation && !confirmed.current) {
      submitter.current = button; setConfirming(true); return;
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
    try {
      const encoded = target.enctype === "multipart/form-data" ? body : new URLSearchParams(Array.from(body).flatMap(([key, value]) => typeof value === "string" ? [[key, value]] : []));
      const response = await fetch(action, { method: "POST", body: encoded, headers: { "X-Aichive-UI": "resilient-form" }, credentials: "same-origin", redirect: "follow", signal: AbortSignal.timeout(30000) });
      const json = response.headers.get("Content-Type")?.includes("application/json");
      const payload = json ? await response.json() : null;
      const destination = json && typeof payload?.destination === "string" ? payload.destination : !json && response.redirected ? response.url : "";
      if (!destination) { setError(formErrors.unavailable); return; }
      const result = actionResult(destination, location.origin);
      if (!response.ok || !result.ok) { setError(operation === "login" && result.code === "unauthenticated" ? "이메일과 비밀번호를 확인해 주세요. 입력한 내용은 유지됩니다." : formErrors[result.code] ?? formErrors.unavailable); return; }
      if (operation === "logout" || operation === "withdraw") clearDrafts();
      if (refreshOnSuccess) { setNotice(successMessage ?? "변경 사항을 저장했습니다."); router.refresh(); return; }
      // A full navigation clears stale authority snapshots and preserves native redirect behavior.
      location.assign(result.path);
    } catch { setError(formErrors.unavailable); }
    finally { locked.current = false; setPending(false); controls.forEach((element, index) => { element.disabled = states[index]; }); }
  }
  return <><form {...props} action={typeof props.action==="string"?withListContext(props.action,listReturn):props.action} ref={form} method={method} onSubmit={submit} aria-busy={pending} onInvalidCapture={event => {
    const field = event.target as HTMLInputElement;
    field.setAttribute("aria-invalid", "true");
  }} onInputCapture={event => {
    const field = event.target as HTMLInputElement;
    if (field.validity?.valid) field.removeAttribute("aria-invalid");
  }}>
    {error && <div ref={errorBox} className="formFeedback" role="alert" tabIndex={-1} aria-labelledby={id}>
      <strong id={id}>처리하지 못했습니다</strong><p>{error}</p>
      <button type="button" data-variant="secondary" onClick={() => form.current?.querySelector<HTMLElement>('input:not([type=hidden]):not([type=checkbox]),select,textarea')?.focus()}>입력 내용 확인</button>
    </div>}
    {children}
    {confirming && <section ref={confirmationBox} className="formFeedback" role="group" aria-label="최종 확인" tabIndex={-1}>
      <h3>제출 전에 확인해 주세요</h3><p>{confirmation}</p>
      <button type="button" data-variant="secondary" onClick={() => { setConfirming(false); submitter.current?.focus(); }}>돌아가기</button>
      <button type="button" onClick={() => { confirmed.current = true; form.current?.requestSubmit(submitter.current instanceof HTMLButtonElement ? submitter.current : undefined); }}>확인하고 제출</button>
    </section>}
  </form><p className="formStatus" role="status" aria-atomic="true">{pending ? "저장 중입니다. 응답을 기다려 주세요." : notice}</p></>;
}

