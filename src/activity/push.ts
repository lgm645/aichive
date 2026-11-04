import "server-only";
import { createClient } from "@supabase/supabase-js";
import webPush from "web-push";
import { authConfig } from "../platform/auth/config";
import { pushEndpoint } from "./push-endpoint";

interface Job { id: string; claim: string; event: string; kind: "answer" | "comment"; endpoint: string; p256dh: string; auth: string }

export async function dispatchActivityPush() {
  const { AICHIVE_PUSH_WORKER_KEY: secret, AICHIVE_VAPID_PUBLIC_KEY: publicKey, AICHIVE_VAPID_PRIVATE_KEY: privateKey } = process.env;
  if (!secret || !publicKey || !privateKey) return { processed: 0, enabled: false };
  const { url, publishableKey, origin } = authConfig(process.env);
  const client = createClient(url, publishableKey, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  const { data, error } = await client.rpc("claim_activity_push", { p_secret: secret });
  if (error || !Array.isArray(data)) throw new Error("Push queue unavailable");
  const jobs = data as Job[];
  for (let i = 0; i < jobs.length; i += 4) {
    const settled = await Promise.allSettled(jobs.slice(i, i + 4).map(async job => {
      let endpoint: string;
      try { endpoint = pushEndpoint(job.endpoint); }
      catch {
        const { error } = await client.rpc("finish_activity_push", { p_secret: secret, p_id: job.id, p_claim: job.claim, p_outcome: "expired" });
        if (error) throw new Error("Push queue update failed");
        return;
      }
      let outcome = "sent";
      try {
        await webPush.sendNotification({ endpoint, keys: { p256dh: job.p256dh, auth: job.auth } }, JSON.stringify({
          id: job.event, body: job.kind === "answer" ? "내 질문에 새 답변이 달렸어요." : "내 답변에 새 댓글이 달렸어요.",
        }), { vapidDetails: { subject: origin, publicKey, privateKey }, TTL: 3600, timeout: 6500, urgency: "normal" });
      } catch (error) {
        const status = (error as { statusCode?: number }).statusCode;
        outcome = status === 404 || status === 410 ? "expired" : "retry";
      }
      const { error } = await client.rpc("finish_activity_push", { p_secret: secret, p_id: job.id, p_claim: job.claim, p_outcome: outcome });
      if (error) throw new Error("Push queue update failed");
    }));
    if (settled.some(result => result.status === "rejected")) throw new Error("Push queue update failed");
  }
  return { processed: jobs.length, enabled: true };
}

export function kickActivityPush() {
  return dispatchActivityPush().catch(() => { console.warn("Activity push delivery deferred"); });
}
