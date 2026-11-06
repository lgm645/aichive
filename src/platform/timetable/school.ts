const endpoint = "https://knuin.knu.ac.kr/public/web/stddm/lsspr/syllabus/lectPlnInqr/selectListLectPlnInqr";
const byteLimit = 20_000_000;
export const sectionLimit = 20_000;

export class SchoolCatalogError extends Error {
  constructor(readonly code: "upstream" | "invalid" | "timeout") { super(code); }
}

export async function fetchSchoolRows(
  search: Record<string, string>, signal: AbortSignal, fetcher = fetch,
): Promise<{ success: true; data: Record<string, unknown>[] }> {
  const deadline = AbortSignal.any([signal, AbortSignal.timeout(15_000)]);
  let bytes: Buffer;
  try {
    const response = await fetcher(endpoint, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ search }), signal: deadline, redirect: "error", cache: "no-store",
    });
    if (!response.ok || !response.body) {
      await response.body?.cancel();
      throw new SchoolCatalogError("upstream");
    }
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > byteLimit) {
          await reader.cancel();
          throw new SchoolCatalogError("invalid");
        }
        chunks.push(value);
      }
    } finally { reader.releaseLock(); }
    bytes = Buffer.concat(chunks, size);
  } catch (error) {
    if (error instanceof SchoolCatalogError) throw error;
    throw new SchoolCatalogError(deadline.aborted ? "timeout" : "upstream");
  }
  try {
    const payload = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    if (payload?.success !== true || !Array.isArray(payload.data) || payload.data.length > sectionLimit) throw new TypeError();
    return payload;
  } catch { throw new SchoolCatalogError("invalid"); }
}
