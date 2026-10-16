import { SanctionError } from "./sanctions";

const versions = ["expected_version", "expected_grant_version", "expected_actor_version", "safe_reason", "internal_reason"];
const operations: Record<string, string[]> = { appeal: ["action_id", "explanation"], warn: ["reference_id", ...versions, "expected_referral_version"], restrict: ["reference_id", ...versions, "expected_referral_version"], retract: ["reference_id", ...versions], release: ["reference_id", ...versions], review: ["appeal_id", ...versions], close: ["appeal_id", ...versions] };
export async function sanctionForm(request: Request, scope: "owner" | "manager") {
  try {
    if (request.headers.get("content-type")?.split(";", 1)[0].trim() !== "application/x-www-form-urlencoded" || Number(request.headers.get("content-length")) > 32768) throw new Error();
    const reader = request.body?.getReader(); if (!reader) throw new Error();
    const chunks: Uint8Array[] = []; let bytes = 0;
    try { while (true) { const { done, value } = await reader.read(); if (done) break; bytes += value.byteLength; if (bytes > 32768) { await reader.cancel(); throw new Error(); } chunks.push(value); } } finally { reader.releaseLock(); }
    const buffer = new Uint8Array(bytes); let offset = 0; for (const c of chunks) { buffer.set(c, offset); offset += c.length; }
    const raw = new TextDecoder("utf-8", { fatal: true }).decode(buffer); decodeURIComponent(raw.replace(/\+/g, " "));
    const form = new URLSearchParams(raw), op = form.get("operation");
    if (!op || !Object.hasOwn(operations, op) || (scope === "owner") !== (op === "appeal")) throw new Error();
    const fields = ["operation", ...operations[op]];
    for (const k of form.keys()) if (!fields.includes(k) || form.getAll(k).length !== 1) throw new Error();
    for (const k of fields) if (!form.has(k)) throw new Error();
    return form;
  } catch { throw new SanctionError("invalid_input"); }
}
