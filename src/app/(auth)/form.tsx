import Link from "next/link";
import { authConfigured } from "../auth/context";
import { messages } from "../auth/messages";
import styles from "./form.module.css";

export type Search = Promise<{ message?: string; next?: string }>;
export function AuthFrame({ title, message, children, beforeTitle, signedIn = false, wide = false }: { title: string; message?: string; children: React.ReactNode; beforeTitle?: React.ReactNode; signedIn?: boolean; wide?: boolean }) {
  const configured = authConfigured();
  return <main id="main-content" className={styles.frame} data-wide={wide || undefined}>
    {beforeTitle}
    <h1>{title}</h1>
    {configured && message && Object.hasOwn(messages, message) && <p role="status">{messages[message]}</p>}
    {!configured ? <p role="status">{messages.unavailable}</p> : children}
    <nav aria-label="계정 메뉴">{!signedIn && <><Link href="/login">로그인</Link><Link href="/signup">회원가입</Link><Link href="/forgot-password">비밀번호 재설정</Link></>}<Link href="/account/profile">내 프로필</Link><Link href="/">공지 목록</Link></nav>
  </main>;
}
export function EmailField() { return <label>이메일<input type="email" name="email" autoComplete="email" required maxLength={254} /></label>; }
export function PasswordField({ creating = false }: { creating?: boolean }) { return <label>비밀번호<input type="password" name="password" autoComplete={creating ? "new-password" : "current-password"} required minLength={8} maxLength={128} /><small>8~128자</small></label>; }
