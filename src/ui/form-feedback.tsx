"use client";

import { createContext, useContext, useEffect, useId, useRef, useState, type ReactNode, type RefObject, type SyntheticEvent } from "react";
import { fieldProblem, serverField } from "./field-validation";

type Control = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
interface Issue { name: string; label: string; message: string; target: string; errorId: string; }
const Context = createContext<Record<string, Issue>>({});
export const FormFeedbackProvider = Context.Provider;

function reveal(element: HTMLElement | null) {
  for (let parent = element?.parentElement; parent; parent = parent.parentElement) {
    if (parent instanceof HTMLDetailsElement) parent.open = true;
  }
  element?.focus();
}

function controls(form: HTMLFormElement | null, includeDisabled = false) {
  return Array.from(form?.querySelectorAll<Control>("input,select,textarea") ?? [])
    .filter(field => field.name && field.type !== "hidden" && (includeDisabled || field.willValidate));
}

function problem(field: Control) {
  return fieldProblem({
    value: field.value, type: field.type, required: field.required, validity: field.validity,
    ...("maxLength" in field ? { maxLength: field.maxLength, minLength: field.minLength } : {}),
    ...("files" in field ? { files: field.files, accept: field.accept, maxBytes: Number(field.getAttribute("data-max-bytes")) || undefined } : {}),
  });
}

export function useFormFeedback(form: RefObject<HTMLFormElement | null>, children?: ReactNode) {
  const prefix = useId();
  const [issues, setIssues] = useState<Record<string, Issue>>({});
  const frame = useRef(0);
  const summaryId = prefix + "-summary";

  function issue(field: Control, message: string): Issue {
    const key = encodeURIComponent(field.name);
    if (!field.id) field.id = prefix + "-field-" + key;
    const labelText = Array.from(field.labels?.[0]?.childNodes ?? [])
      .filter(node => node.nodeType === Node.TEXT_NODE).map(node => node.textContent).join(" ").trim();
    const label = field.getAttribute("aria-label") || labelText || field.name;
    return { name: field.name, label, message, target: field.id, errorId: prefix + "-error-" + key };
  }

  function focusSummary() {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => reveal(document.getElementById(summaryId)));
  }

  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  useEffect(() => {
    const byName = new Map(controls(form.current, true).map(field => [field.name, field]));
    // Conditional controls can disappear without sending an input event.
    if (Object.keys(issues).some(name => !byName.has(name))) {
      setIssues(current => Object.fromEntries(Object.entries(current).filter(([name]) => byName.has(name))));
    }
    const restore: Array<() => void> = [];
    for (const item of Object.values(issues)) {
      const field = byName.get(item.name);
      if (!field) continue;
      const previous = field.getAttribute("aria-invalid");
      field.setAttribute("aria-invalid", "true");
      const tokens = () => (field.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(token => token && token !== item.errorId);
      field.setAttribute("aria-describedby", [item.errorId, ...tokens()].join(" "));
      restore.push(() => {
        const remaining = tokens();
        if (remaining.length) field.setAttribute("aria-describedby", remaining.join(" "));
        else field.removeAttribute("aria-describedby");
        if (previous === null) field.removeAttribute("aria-invalid");
        else field.setAttribute("aria-invalid", previous);
      });
    }
    return () => restore.forEach(cleanup => cleanup());
  }, [issues, form, children]);

  function invalid(event: SyntheticEvent<HTMLFormElement>) {
    const field = event.target as Control;
    if (!field.name || field.type === "hidden") return;
    event.preventDefault();
    const item = issue(field, problem(field) || "입력 내용을 확인해 주세요.");
    setIssues(current => ({ ...current, [field.name]: item }));
    focusSummary();
  }

  function input(event: SyntheticEvent<HTMLFormElement>) {
    const field = event.target as Control;
    if (!field.name || field.type === "hidden") return;
    if (!issues[field.name] && field.type !== "file") return;
    const text = problem(field);
    const item = text ? issue(field, text) : null;
    setIssues(current => {
      if (!item && !current[field.name]) return current;
      const next = { ...current };
      if (item) next[field.name] = item;
      else delete next[field.name];
      return next;
    });
  }

  function validate() {
    const next: Record<string, Issue> = {};
    for (const field of controls(form.current)) {
      const text = problem(field);
      if (text) next[field.name] = issue(field, text);
    }
    setIssues(next);
    if (!Object.keys(next).length) return true;
    focusSummary();
    return false;
  }

  function server(code: string, message: string) {
    const fields = controls(form.current, true);
    const name = serverField(code, fields.map(field => field.name));
    const field = fields.find(field => field.name === name);
    if (field) setIssues({ [field.name]: issue(field, message) });
  }

  return { context: issues, summaryId, invalid, input, validate, server };
}

export function FieldError({ name }: { name: string }) {
  const item = useContext(Context)[name];
  return item ? <span className="fieldError" id={item.errorId}>{item.message}</span> : null;
}

export function FieldErrorSummary() {
  const items = Object.values(useContext(Context));
  if (!items.length) return null;
  return <ul className="fieldErrorLinks">{items.map(item => <li key={item.name}>
    <a href={"#" + item.target} onClick={event => {
      event.preventDefault();
      reveal(document.getElementById(item.target));
    }}>{item.label} · {item.message}</a>
  </li>)}</ul>;
}
