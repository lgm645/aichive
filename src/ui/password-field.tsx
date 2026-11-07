"use client";
import { useId, useState } from "react";
import { FieldError } from "./form-feedback";
export function PasswordInput({ creating = false }: { creating?: boolean }) {
  const [visible, setVisible] = useState(false), id = useId();
  return <label>비밀번호<span className="passwordInput"><input id={id} type={visible ? "text" : "password"} name="password" autoComplete={creating ? "new-password" : "current-password"} required minLength={8} maxLength={128} aria-describedby={id + "-help"} /><button type="button" data-variant="secondary" aria-controls={id} aria-pressed={visible} onClick={() => setVisible(value => !value)}>{visible ? "숨기기" : "표시"}</button></span><FieldError name="password"/><small id={id + "-help"}>8~128자 · 비밀번호 관리자와 붙여넣기를 사용할 수 있습니다.</small></label>;
}

