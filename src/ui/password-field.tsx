"use client";
import { useId, useState } from "react";
import { FieldError } from "./form-feedback";
export function PasswordInput({ creating = false }: { creating?: boolean }) {
  const [visible, setVisible] = useState(false), id = useId();
  return <div className="passwordField"><label htmlFor={id}>비밀번호</label><span className="passwordInput"><input id={id} type={visible ? "text" : "password"} name="password" autoComplete={creating ? "new-password" : "current-password"} autoCapitalize="none" autoCorrect="off" spellCheck={false} required minLength={8} maxLength={128} aria-describedby={id + "-help"} /><button type="button" data-variant="secondary" aria-label={visible ? "비밀번호 숨기기" : "비밀번호 표시"} aria-controls={id} aria-pressed={visible} onClick={() => setVisible(value => !value)}>{visible ? "숨기기" : "표시"}</button></span><FieldError name="password"/><small id={id + "-help"}>{creating ? "8~128자로 입력해 주세요. 다른 사이트와 다른 비밀번호를 권장합니다." : "가입할 때 사용한 비밀번호를 입력해 주세요."}</small></div>;
}

