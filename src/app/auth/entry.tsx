import Link from "next/link";

// Static link only: public notice rendering/cache never reads a user session.
export function AccountEntry() {
  return <nav aria-label="계정" style={{ padding: "0.75rem 1.5rem", textAlign: "right", display: "flex", justifyContent: "flex-end", gap: "1rem" }}><Link href="/qna">Q&A</Link><Link href="/account/profile">내 계정</Link></nav>;
}
