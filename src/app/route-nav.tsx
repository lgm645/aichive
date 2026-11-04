"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./route-nav.module.css";

export interface NavItem { href: string; label: string; exact?: boolean; activeOn?: string[]; inactiveOn?: string[]; }

export function RouteNav({ label, items, variant = "section" }: { label: string; items: NavItem[]; variant?: "primary" | "section" }) {
  const pathname = usePathname();
  return <nav aria-label={label} className={`${styles.nav} ${styles[variant]}`}>
    {items.map(item => {
      const matches = (target: string) => pathname === target || (!item.exact && pathname.startsWith(`${target}/`));
      const active = !!pathname && (item.activeOn ?? [item.href]).some(matches) && !item.inactiveOn?.some(matches);
      return <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined}>{item.label}</Link>;
    })}
  </nav>;
}
