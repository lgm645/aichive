import { requireAccount, type AccountClient } from "./account";
import { AuthError } from "./public";

// Auth's public community interface. Feature callers never inspect private
// verification/restriction tables or provider-editable metadata themselves.
export type CommunityClient = AccountClient;
export type CommunityAccess = "guest" | "unverified" | "revoked" | "restricted" | "withdrawn" | "profile_required" | "eligible";
export async function communityAccess(client: CommunityClient): Promise<CommunityAccess> {
  try { await requireAccount(client); }
  catch (error) {
    if (error instanceof AuthError && error.code === "unauthenticated") return "guest";
    if (error instanceof AuthError && error.code === "withdrawn") return "withdrawn";
    throw error;
  }
  const { data, error } = await client.rpc("my_qna_access");
  if (error || !["guest", "unverified", "revoked", "restricted", "withdrawn", "profile_required", "eligible"].includes(String(data))) throw new AuthError("unavailable");
  return data as CommunityAccess;
}
