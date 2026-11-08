import type { AnchorHTMLAttributes, ReactNode } from "react";
export default function Link({ children, prefetch: _prefetch, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { children?: ReactNode; prefetch?: boolean }) { return <a {...props}>{children}</a>; }
export function useRouter() { return { refresh() { window.dispatchEvent(new Event("fixture-refresh")); } }; }
export function usePathname() { return location.pathname; }

