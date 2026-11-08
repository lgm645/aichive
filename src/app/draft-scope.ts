import "server-only";
import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { requireAccount, type AccountClient } from "../auth/account";
import { draftEpochCookie, draftEpochValue } from "../ui/draft-store";
export async function accountDraftScope(client: AccountClient) {
  try {
    const account = await requireAccount(client);
    const epoch = draftEpochValue((await cookies()).get(draftEpochCookie)?.value);
    const accountKey = createHash("sha256").update("aichive-ui-draft:" + account.account_id).digest("hex").slice(0, 32);
    return "account:" + accountKey + (epoch ? ":" + epoch : "");
  } catch { return undefined; } // Optional recovery never blocks the editor or falls back to guest storage.
}

