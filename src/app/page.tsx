import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

// Keep existing public bookmarks while using the current RPC-backed feed.
// No database or session is needed to resolve the application entry point.
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const input = await searchParams, query = new URLSearchParams();
  for (const key of ["source", "category", "q", "page", "limit"]) {
    const raw = input[key], value = Array.isArray(raw) ? raw[0] : raw;
    if (typeof value === "string" && value.trim()) query.set(key, value.trim());
  }
  redirect("/notices/all" + (query.size ? "?" + query.toString() : ""));
}

export const metadata = { title: "공지 모아보기 · AICHIVE" };
