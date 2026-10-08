import "server-only";
import { pageAuth } from "../auth/context";
import { communityAccess, type CommunityAccess } from "../../auth/community";

export async function qnaPageContext() {
  const client = await pageAuth();
  let access: CommunityAccess | "unavailable";
  try { access = await communityAccess(client); } catch { access = "unavailable"; }
  return { client, access };
}
