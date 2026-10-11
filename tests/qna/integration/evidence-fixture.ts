import type { SupabaseClient } from "@supabase/supabase-js";
import { openQnaEvidenceDelivery } from "../../../src/platform/qna/evidence-vault";

// Provider-only byte assertion, not an HTTP handler: the test consumes all
// bytes before acknowledging completion. HTTP suites independently prove that
// the production route releases its permit only after response close/abort.
export async function proxyEvidence(env: Record<string, string | undefined>, client: Pick<SupabaseClient, "auth">, answer: unknown, revision?: unknown) {
  const delivery = await openQnaEvidenceDelivery(env, client, answer, revision);
  try { return await delivery.read(); } finally { await delivery.finishAfterResponse(); }
}
