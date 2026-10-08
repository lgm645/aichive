export const evidencePolicy = { bucket: "qna-evidence", maxBytes: 5 * 1024 * 1024, mimeTypes: ["image/png", "image/jpeg"],
  maxPixels: 16_000_000, maxDimension: 8192, maxChannels: 4, decodeSeconds: 3 } as const;
export interface EvidenceImage { bytes: Uint8Array; mimeType: "image/png" | "image/jpeg"; }
export interface EvidenceStorage {
  put(id: string, image: EvidenceImage): Promise<void>;
  removeUnpublished(id: string): Promise<void>;
}
export function validEvidenceBytes(bytes: Uint8Array, mimeType: string): boolean {
  if (!bytes.length || bytes.length > evidencePolicy.maxBytes) return false;
  return mimeType === "image/png" ? bytes.length >= 8 && [137,80,78,71,13,10,26,10].every((v, i) => bytes[i] === v)
    : mimeType === "image/jpeg" && bytes.length >= 3 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
}
