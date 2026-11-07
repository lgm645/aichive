import { FieldError } from "../../ui/form-feedback";
import Link from "next/link";
import { authConfigured } from "../auth/context";
import { messages } from "../auth/messages";
import styles from "./form.module.css";
import { returnPath } from "../../auth/validation";
import { PasswordInput } from "../../ui/password-field";

export type Search = Promise<{ message?: string; next?: string }>;
export function AuthFrame({ title, message, children, beforeTitle, signedIn = false, wide = false, next }: { title: string; message?: string; children: React.ReactNode; beforeTitle?: React.ReactNode; signedIn?: boolean; wide?: boolean; next?: string }) {
  const configured = authConfigured();
  const authLink = (path: string) => next ? path + "?next=" + encodeURIComponent(returnPath(next)) : path;
  const success = !!message && /_(sent|requested|saved|updated|done)$/.test(message);
  return <main id="main-content" className={styles.frame} data-wide={wide || undefined}>
    {beforeTitle}
    <h1>{title}</h1>
    {configured && message && Object.hasOwn(messages, message) && <p role={success ? "status" : "alert"}>{messages[message]}</p>}
    {!configured ? <p role="status">{messages.unavailable}</p> : children}
    <nav aria-label="계정 메뉴">{!signedIn && <><Link href={authLink("/login")}>로그인</Link><Link href={authLink("/signup")}>회원가입</Link><Link href={authLink("/forgot-password")}>비밀번호 재설정</Link></>}<Link href="/account/profile">내 프로필</Link><Link href="/">공지 목록</Link></nav>
  </main>;
}
export function EmailField() { return <label>이메일<input type="email" name="email" autoComplete="email" required maxLength={254} /><FieldError name="email"/></label>; }
export function PasswordField({ creating = false }: { creating?: boolean }) { return <PasswordInput creating={creating} />; }
