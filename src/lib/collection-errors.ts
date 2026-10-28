// Only these application-owned codes may cross a collector/API/log boundary.
// Never serialize a foreign Error, message, cause, SQL query or connection URL.
const codes = [
  "DB_DRIVER_UNSUPPORTED", "DB_URL_REQUIRED", "DB_URL_INVALID", "DB_PROTOCOL_UNSUPPORTED",
  "DB_CONNECTION_FAILED", "DB_SCHEMA_NOT_READY", "DB_METADATA_NOT_READY", "DB_REGISTRY_NOT_READY",
  "DB_INIT_FAILED", "DB_CLOSE_FAILED", "CLI_ARGUMENT_INVALID", "SOURCE_UNKNOWN", "SOURCE_DISABLED",
  "SOURCE_NOT_COLLECTIBLE", "SOURCE_FETCH_FAILED", "SOURCE_EMPTY", "NOTICE_WRITE_FAILED",
  "NO_TARGETS", "DATE_REPAIR_FAILED", "REFRESH_METADATA_FAILED", "COLLECTION_FAILED",
  "SUMMARY_WRITE_FAILED", "REFRESH_STATUS_FAILED", "REFRESH_CLAIM_FAILED", "CACHE_REFRESH_FAILED",
  "COLLECTION_HEALTH_FAILED",
] as const;

export type CollectionErrorCode = typeof codes[number];

export class CollectionError extends Error {
  constructor(readonly code: CollectionErrorCode) {
    super(code);
    this.name = "CollectionError";
  }
}

export function safeErrorCode(error: unknown, fallback: CollectionErrorCode): CollectionErrorCode {
  return error instanceof CollectionError && codes.includes(error.code) ? error.code : fallback;
}
