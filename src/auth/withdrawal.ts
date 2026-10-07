import { verifiedUser, type AccountClient } from "./account";
import { AuthError } from "./public";

export async function withdraw(client: AccountClient) {
  await verifiedUser(client);
  // Commit the authoritative denial and retry job before provider revocation.
  // Idempotent SQL permits retry even when the account is already withdrawn.
  const { data, error } = await client.rpc("withdraw_my_account");
  if (error || typeof data !== "string") throw new AuthError("unavailable");
  let revoked = false;
  try { revoked = !(await client.auth.signOut({ scope: "global" })).error; } catch { /* Retry job remains authoritative. */ }
  if (!revoked) await client.auth.signOut({ scope: "local" }).catch(() => undefined);
  return { account_id: data, provider_revocation: revoked ? "complete" as const : "pending" as const };
}

export interface CleanupJob { account_id: string; auth_user_id: string | null; public_attribution: "unknown" | "none" | "retained"; }
export interface CleanupPort {
  // Atomically claims an eligible fair batch; not a read-only oldest-jobs query.
  // Failed/waiting claims become eligible again after the worker lease expires.
  pending(): Promise<CleanupJob[]>;
  removeProviderIdentity(id: string): Promise<void>;
  finishPrivateCleanup(accountId: string): Promise<boolean>;
}

// No HTTP endpoint/scheduler in this slice. A future authorized operator invokes
// this with the narrow server adapter, never with user-supplied jobs/attribution.
// Delivery is at-least-once; both operations must tolerate a lease-expiry retry.
export async function retryCleanup(port: CleanupPort) {
  const jobs = await port.pending();
  const results: Array<{ account_id: string; state: "complete" | "waiting_attribution" | "retry" }> = [];
  for (const job of jobs) {
    try {
      if (job.auth_user_id) await port.removeProviderIdentity(job.auth_user_id);
      const done = await port.finishPrivateCleanup(job.account_id);
      results.push({ account_id: job.account_id, state: done ? "complete" : "waiting_attribution" });
    } catch { results.push({ account_id: job.account_id, state: "retry" }); }
  }
  return results;
}
