import { redirect } from "next/navigation";
export default function Account() { redirect("/account/profile"); }

export const metadata = { title: "마이페이지 · AICHIVE" };
