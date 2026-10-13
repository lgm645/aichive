import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { authConfig, AuthConfigurationError } from "../auth/config";
import { evidencePolicy, validEvidenceBytes } from "./evidence-policy";
import { evidenceUUID, vaultObject, vaultPolicy, type VaultObject } from "./evidence-vault-contract";

type FailureCode = "copy_failed" | "integrity_failed" | "retire_failed" | "closure_failed" | "unexpected_versions";
class ConversionFailure extends Error { constructor(readonly code: FailureCode) { super("Q&A evidence conversion blocked"); } }
interface ConversionObject extends VaultObject {
  sourcePath: string; state: string; sha256: string | null; versions: { version: string | null; archivedAt: string | null }[];
}
function conversionObject(value: unknown): ConversionObject {
  const object = vaultObject(value), row = value as Record<string, unknown>;
  if (row.source_path !== object.evidenceId || typeof row.state !== "string" || !["inventoried", "verified", "retiring", "blocked"].includes(row.state)
    || (row.sha256 !== null && (typeof row.sha256 !== "string" || !/^[0-9a-f]{64}$/.test(row.sha256))) || !Array.isArray(row.source_versions)) {
    throw new AuthConfigurationError();
  }
  const versions = row.source_versions.map(value => {
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new AuthConfigurationError();
    const entry = value as Record<string, unknown>;
    if (entry.archived_at !== null && typeof entry.archived_at !== "string") throw new AuthConfigurationError();
    return { version: entry.version === null ? null : evidenceUUID(entry.version), archivedAt: entry.archived_at as string | null };
  });
  return { ...object, sourcePath: object.evidenceId, state: row.state, sha256: row.sha256 as string | null, versions };
}
function digest(bytes: Uint8Array) { return createHash("sha256").update(bytes).digest("hex"); }

export interface VaultConversionResult { converted: number; blocked: number; failures: FailureCode[]; }
// Operator-only server function. Inventory and both bucket names are fixed;
// it accepts no object path, bucket, URL or client-supplied attribution.
// Hosted execution/production mutation still requires its separate approval.
export async function convertQnaEvidenceVault(env: Record<string, string | undefined>, limit = 10): Promise<VaultConversionResult> {
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw new AuthConfigurationError();
  const config = authConfig(env), secret = env.SUPABASE_SECRET_KEY;
  if (!secret || secret.startsWith("replace-")) throw new AuthConfigurationError();
  const admin = createClient(config.url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
  const rpc = async (name: string, args: Record<string, unknown>) => {
    const response = await admin.rpc(name, args);
    if (response.error) throw new AuthConfigurationError();
    return response.data as unknown;
  };
  const inventory = await rpc("qna_evidence_vault_inventory", { p_limit: limit });
  if (!Array.isArray(inventory)) throw new AuthConfigurationError();
  const objects = inventory.map(conversionObject), result: VaultConversionResult = { converted: 0, blocked: 0, failures: [] };

  // Bounded downloads also verify MIME and exact size. All physical paths come
  // from the service-only inventory, not operator/request URL arguments.
  const download = async (item: ConversionObject, source: boolean, version?: string | null): Promise<Uint8Array> => {
    const bucket = source ? vaultPolicy.legacyBucket : vaultPolicy.bucket;
    const objectName = source ? item.sourcePath : item.objectName;
    const url = new URL(`${config.url}/storage/v1/object/authenticated/${bucket}/${objectName}`);
    if (version) url.searchParams.set("versionId", version);
    const response = await fetch(url, { cache: "no-store", headers: { Authorization: `Bearer ${secret}`, apikey: secret },
      signal: AbortSignal.timeout(vaultPolicy.deliverySeconds * 1000) });
    if (!response.ok || response.headers.get("content-type")?.split(";")[0] !== item.mimeType || !response.body) {
      await response.body?.cancel(); throw new ConversionFailure("integrity_failed");
    }
    const size = response.headers.get("content-length");
    if (size !== null && Number(size) !== item.byteSize) { await response.body.cancel(); throw new ConversionFailure("integrity_failed"); }
    const reader = response.body.getReader(), parts: Uint8Array[] = []; let length = 0;
    try {
      while (true) {
        const part = await reader.read(); if (part.done) break;
        length += part.value.byteLength;
        if (length > item.byteSize || length > evidencePolicy.maxBytes) { await reader.cancel(); throw new ConversionFailure("integrity_failed"); }
        parts.push(part.value);
      }
    } finally { reader.releaseLock(); }
    if (length !== item.byteSize) throw new ConversionFailure("integrity_failed");
    const bytes = new Uint8Array(length); let offset = 0;
    for (const part of parts) { bytes.set(part, offset); offset += part.byteLength; }
    if (!validEvidenceBytes(bytes, item.mimeType)) throw new ConversionFailure("integrity_failed");
    return bytes;
  };

  for (const item of objects) {
    let phase: FailureCode = "copy_failed";
    const signedUrls: string[] = [];
    try {
      let sourceHash = item.sha256;
      if (item.versions.length) {
        const current = item.versions.filter(v => v.archivedAt === null);
        if (current.length !== 1) throw new ConversionFailure("unexpected_versions");
        const original = await download(item, true, current[0].version);
        sourceHash = digest(original);
        // An unexpected differing archived version is preserved and blocks
        // conversion; one logical immutable evidence ID cannot silently choose
        // a different byte history. Ordinary uploads never overwrite evidence.
        for (const version of item.versions) {
          if (digest(await download(item, true, version.version)) !== sourceHash) throw new ConversionFailure("unexpected_versions");
          const signed = await admin.storage.from(vaultPolicy.legacyBucket).createSignedUrl(item.sourcePath, 3600,
            { ...(version.version ? { versionId: version.version } : {}), cacheNonce: randomUUID() });
          if (signed.error || !signed.data?.signedUrl) throw new ConversionFailure("closure_failed");
          signedUrls.push(signed.data.signedUrl);
        }
        const single = await admin.storage.from(vaultPolicy.legacyBucket).createSignedUrl(item.sourcePath, 3600);
        const bulk = await admin.storage.from(vaultPolicy.legacyBucket).createSignedUrls([item.sourcePath], 3600);
        if (single.error || !single.data?.signedUrl || bulk.error || !bulk.data?.[0]?.signedUrl) throw new ConversionFailure("closure_failed");
        signedUrls.push(single.data.signedUrl, bulk.data[0].signedUrl);
        // Copy preserves the original; duplicate destinations are accepted only
        // after independently downloading and matching their actual SHA-256.
        const copy = await admin.storage.from(vaultPolicy.legacyBucket).copy(item.sourcePath, item.objectName,
          { destinationBucket: vaultPolicy.bucket, ...(current[0].version ? { sourceVersionId: current[0].version } : {}) });
        if (copy.error && !(await admin.storage.from(vaultPolicy.bucket).info(item.objectName)).data) throw new ConversionFailure("copy_failed");
      } else if (!sourceHash) {
        throw new ConversionFailure("integrity_failed");
      }
      phase = "integrity_failed";
      const copied = await download(item, false);
      if (digest(copied) !== sourceHash) throw new ConversionFailure("integrity_failed");
      await rpc("verify_qna_evidence_conversion", { p_evidence_id: item.evidenceId, p_source_sha256: sourceHash,
        p_copy_sha256: digest(copied), p_byte_size: copied.byteLength, p_mime_type: item.mimeType });
      phase = "retire_failed";
      await rpc("retire_qna_evidence_conversion", { p_evidence_id: item.evidenceId });
      if (item.versions.length) {
        const entries = item.versions.map(v => v.version ? { path: item.sourcePath, versionId: v.version } : item.sourcePath);
        if ((await admin.storage.from(vaultPolicy.legacyBucket).remove(entries)).error) throw new ConversionFailure("retire_failed");
      }
      phase = "closure_failed";
      if (!(await admin.storage.from(vaultPolicy.legacyBucket).download(item.sourcePath)).error) throw new ConversionFailure("closure_failed");
      for (const url of signedUrls) {
        const parsed = new URL(url);
        if (parsed.origin !== config.url || !parsed.pathname.startsWith(`/storage/v1/object/sign/${vaultPolicy.legacyBucket}/`)) throw new ConversionFailure("closure_failed");
        const response = await fetch(parsed, { cache: "no-store", headers: { "Cache-Control": "no-cache" }, redirect: "error",
          signal: AbortSignal.timeout(vaultPolicy.deliverySeconds * 1000) });
        const bytes = new Uint8Array(await response.arrayBuffer());
        if (![400, 401, 403, 404, 410].includes(response.status) || digest(bytes) === sourceHash) throw new ConversionFailure("closure_failed");
      }
      // The SQL close gate independently verifies that EVERY old storage row
      // (including explicit archived versions) is absent and the new map exists.
      await rpc("close_qna_evidence_conversion", { p_evidence_id: item.evidenceId, p_fresh_access_denied: true });
      result.converted++;
    } catch (error) {
      const code = error instanceof ConversionFailure ? error.code : phase;
      await rpc("block_qna_evidence_conversion", { p_evidence_id: item.evidenceId, p_error_code: code });
      result.blocked++; result.failures.push(code);
    } finally {
      // Never persist/log tokens, keys, object names or full Storage errors.
      signedUrls.length = 0;
    }
  }
  return result;
}
