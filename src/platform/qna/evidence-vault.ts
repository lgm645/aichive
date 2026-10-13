import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { authConfig, AuthConfigurationError } from "../auth/config";
import { evidencePolicy, validEvidenceBytes, type EvidenceImage } from "./evidence-policy";
import { evidenceUUID, vaultObject, vaultDelivery, vaultPolicy, type VaultObject } from "./evidence-vault-contract";

const workerId = randomUUID();
let activeDeliveries = 0;
export class EvidenceDeliveryError extends Error {
  constructor(readonly code: "not_found" | "forbidden" | "unavailable") {
    super("Q&A evidence delivery is unavailable.");
    this.name = "EvidenceDeliveryError";
  }
}
export function evidenceDigest(bytes: Uint8Array): string { return createHash("sha256").update(bytes).digest("hex"); }
function qnaVaultClient(env: Record<string, string | undefined>) {
  const config = authConfig(env), secret = env.SUPABASE_SECRET_KEY;
  if (!secret || secret.startsWith("replace-")) throw new AuthConfigurationError();
  // Kept inside server-only platform code. Feature/HTTP APIs never receive it.
  return { config, secret, client: createClient(config.url, secret, { auth: { persistSession: false, autoRefreshToken: false } }) };
}
async function vaultRPC(client: Pick<SupabaseClient, "rpc">, name: string, args: Record<string, unknown>): Promise<unknown> {
  const result = await client.rpc(name, args);
  if (result.error) throw new AuthConfigurationError();
  return result.data;
}
// This internal downloader always targets the one fixed Q&A vault. Its object
// name comes from the service-only SQL mapping, never a request path/query.
async function readQnaVaultObject(env: Record<string, string | undefined>, descriptor: VaultObject, signal?: AbortSignal): Promise<EvidenceImage> {
  const { config, secret } = qnaVaultClient(env);
  const response = await fetch(`${config.url}/storage/v1/object/authenticated/${vaultPolicy.bucket}/${descriptor.objectName}`, {
    headers: { Authorization: `Bearer ${secret}`, apikey: secret }, cache: "no-store",
    signal: AbortSignal.any([AbortSignal.timeout(vaultPolicy.deliverySeconds * 1000), ...(signal ? [signal] : [])]),
  });
  if (!response.ok || response.headers.get("content-type")?.split(";")[0] !== descriptor.mimeType || !response.body) {
    await response.body?.cancel(); throw new AuthConfigurationError();
  }
  const declaredLength = response.headers.get("content-length");
  if (declaredLength !== null && Number(declaredLength) !== descriptor.byteSize) { await response.body.cancel(); throw new AuthConfigurationError(); }
  const reader = response.body.getReader(), chunks: Uint8Array[] = [];
  let length = 0;
  try {
    while (true) {
      const part = await reader.read(); if (part.done) break;
      length += part.value.byteLength;
      if (length > descriptor.byteSize || length > evidencePolicy.maxBytes) { await reader.cancel(); throw new AuthConfigurationError(); }
      chunks.push(part.value);
    }
  } finally { reader.releaseLock(); }
  if (length !== descriptor.byteSize) throw new AuthConfigurationError();
  const bytes = new Uint8Array(length); let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  if (!validEvidenceBytes(bytes, descriptor.mimeType)) throw new AuthConfigurationError();
  return { bytes, mimeType: descriptor.mimeType };
}

export async function putQnaEvidence(env: Record<string, string | undefined>, id: string, image: EvidenceImage): Promise<void> {
  if (!validEvidenceBytes(image.bytes, image.mimeType)) throw new AuthConfigurationError();
  const { client } = qnaVaultClient(env), evidenceId = evidenceUUID(id);
  const descriptor = vaultObject(await vaultRPC(client, "allocate_qna_evidence_object", { p_evidence_id: evidenceId }));
  if (descriptor.evidenceId !== evidenceId || descriptor.byteSize !== image.bytes.byteLength || descriptor.mimeType !== image.mimeType) throw new AuthConfigurationError();
  await client.storage.from(vaultPolicy.bucket).upload(descriptor.objectName, image.bytes,
    { contentType: image.mimeType, upsert: false, cacheControl: "0" });
  // A retry may encounter a stored copy. Never confirm from upload status alone.
  const stored = await readQnaVaultObject(env, descriptor), digest = evidenceDigest(image.bytes);
  if (evidenceDigest(stored.bytes) !== digest) throw new AuthConfigurationError();
  await vaultRPC(client, "confirm_qna_evidence_object", { p_evidence_id: evidenceId, p_sha256: digest });
}
export async function removeQnaUnpublishedEvidence(env: Record<string, string | undefined>, id: string): Promise<void> {
  const { client } = qnaVaultClient(env), evidenceId = evidenceUUID(id);
  const result = await vaultRPC(client, "qna_unpublished_evidence_object", { p_evidence_id: evidenceId });
  if (result === null) return;
  const descriptor = vaultObject(result);
  if (descriptor.evidenceId !== evidenceId) throw new AuthConfigurationError();
  const { error } = await client.storage.from(vaultPolicy.bucket).remove([descriptor.objectName]);
  if (error) throw new AuthConfigurationError();
  await vaultRPC(client, "finish_qna_unpublished_evidence_object", { p_evidence_id: evidenceId });
}

export interface QnaEvidenceDelivery {
  read: (signal?: AbortSignal) => Promise<EvidenceImage>;
  // Call ONLY through Next after(() => ...), bound to actual response close.
  // Server response close is not proof of client receipt. Policy B permits
  // already-started transfers to finish later. Never release on handler return.
  finishAfterResponse: () => Promise<void>;
}
export async function openQnaEvidenceDelivery(env: Record<string, string | undefined>, requester: Pick<SupabaseClient, "auth">,
  answerId: unknown, revisionId?: unknown, mode: "public" | "moderator" = "public"): Promise<QnaEvidenceDelivery> {
  const answer = evidenceUUID(answerId), revision = revisionId === undefined ? null : evidenceUUID(revisionId);
  if (activeDeliveries >= vaultPolicy.workerConcurrency) throw new AuthConfigurationError();
  activeDeliveries++;
  let admitted = false;
  try {
    const { data, error } = await requester.auth.getUser();
    let identity: string | null = null;
    if (data.user) {
      if (error || !data.user.email_confirmed_at) throw new AuthConfigurationError();
      identity = evidenceUUID(data.user.id);
    } else if (mode === "moderator") throw new AuthConfigurationError();
    const { client } = qnaVaultClient(env);
    const result = await client.rpc("begin_qna_evidence_delivery", { p_answer_id: answer, p_revision_id: revision,
      p_auth_user_id: identity, p_mode: mode, p_worker_id: workerId });
    if (result.error) {
      // SQLSTATE alone determines the safe route classification. Never expose
      // provider text, identity, hidden-content state or physical object paths.
      throw new EvidenceDeliveryError(result.error.code === "P0002" ? "not_found"
        : result.error.code === "42501" ? "forbidden" : "unavailable");
    }
    admitted = true;
    const descriptor = vaultDelivery(result.data);
    if (descriptor.answerId !== answer || (revision !== null && descriptor.revisionId !== revision)) throw new AuthConfigurationError();
    let closed = false, readStarted = false, finishing: Promise<void> | undefined;
    const stopped = new AbortController();
    return {
      read: async (signal) => {
        // A response permit authorizes one response, never a reusable image
        // handle that could download again after its sender has closed.
        if (closed || readStarted) throw new AuthConfigurationError();
        readStarted = true;
        const requestSignal = AbortSignal.any([stopped.signal, ...(signal ? [signal] : [])]);
        requestSignal.throwIfAborted();
        const image = await readQnaVaultObject(env, descriptor, requestSignal);
        if (evidenceDigest(image.bytes) !== descriptor.sha256) throw new AuthConfigurationError();
        requestSignal.throwIfAborted();
        const fresh = await client.rpc("revalidate_qna_evidence_delivery", { p_permit_id: descriptor.permitId, p_worker_id: workerId });
        if (fresh.error) throw new EvidenceDeliveryError(["P0002", "42501"].includes(fresh.error.code) ? "not_found" : "unavailable");
        // Close can race either await. Block late continuation before releasing
        // its permit. A hide after revalidation still waits for response close.
        requestSignal.throwIfAborted();
        if (closed) throw new AuthConfigurationError();
        return image;
      },
      finishAfterResponse: () => {
        closed = true; stopped.abort();
        // Failure remains a durable orphan; neither time nor a retry of read()
        // can turn an unconfirmed finish into success.
        return finishing ??= vaultRPC(client, "finish_qna_evidence_delivery", { p_permit_id: descriptor.permitId, p_worker_id: workerId })
          .then(() => { activeDeliveries--; });
      },
    };
  } catch (error) {
    // A successfully admitted but interrupted/invalid request leaves its
    // durable permit active. Never guess that another sender has stopped.
    if (!admitted) activeDeliveries--;
    if (error instanceof EvidenceDeliveryError) throw error;
    throw new AuthConfigurationError();
  }
}
