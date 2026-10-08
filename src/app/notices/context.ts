import "server-only";
import { pageAuth } from "../auth/context";
import { requireAccount } from "../../auth/account";
import { AuthError } from "../../auth/public";

export async function noticePageContext() {
  const client = await pageAuth();
  let state: "active" | "guest" | "withdrawn" = "active";
  try { await requireAccount(client); }
  catch (error) {
    if (error instanceof AuthError && error.code === "unauthenticated") state = "guest";
    else if (error instanceof AuthError && error.code === "withdrawn") state = "withdrawn";
    else throw error;
  }
  return { client, state };
}
