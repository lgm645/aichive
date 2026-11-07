import "server-only";
import { createHash } from "node:crypto";
import { requireAccount, type AccountClient } from "../auth/account";
export async function accountDraftScope(client: AccountClient) {
  try {
    const account = await requireAccount(client);
    return "account:" + createHash("sha256").update("aichive-ui-draft:" + account.account_id).digest("hex").slice(0, 32);
  } catch { return undefined; } // Optional recovery never blocks the editor or falls back to guest storage.
}

