// Foreign errors may contain URLs, credentials, SQL or response bodies.
// Only these fixed categories may cross the scheduled collector log boundary.
export type HttpFailureCode =
  | "CONNECT_TIMEOUT" | "REQUEST_TIMEOUT" | "DNS_FAILURE" | "CONNECTION_RESET"
  | "CONNECTION_REFUSED" | "TLS_FAILURE" | "REQUEST_ABORTED"
  | "HTTP_RATE_LIMIT" | "HTTP_SERVER_ERROR" | "HTTP_CLIENT_ERROR" | "HTTP_REDIRECT"
  | "SCOPE_REJECTED" | "REQUEST_BUDGET_EXHAUSTED" | "COLLECTOR_DEADLINE"
  | "HOST_BUSY" | "BODY_LIMIT" | "COLLECTION_STATE_FAILED" | "UNKNOWN";

export interface HttpFailure { code: HttpFailureCode; retryable: boolean }
const fixed: Record<string, HttpFailure> = {
  UND_ERR_CONNECT_TIMEOUT: { code: "CONNECT_TIMEOUT", retryable: true },
  ETIMEDOUT: { code: "CONNECT_TIMEOUT", retryable: true },
  UND_ERR_HEADERS_TIMEOUT: { code: "REQUEST_TIMEOUT", retryable: true },
  UND_ERR_BODY_TIMEOUT: { code: "REQUEST_TIMEOUT", retryable: true },
  EAI_AGAIN: { code: "DNS_FAILURE", retryable: true },
  ENOTFOUND: { code: "DNS_FAILURE", retryable: true },
  ECONNRESET: { code: "CONNECTION_RESET", retryable: true },
  UND_ERR_SOCKET: { code: "CONNECTION_RESET", retryable: true },
  ECONNREFUSED: { code: "CONNECTION_REFUSED", retryable: true },
  CERT_HAS_EXPIRED: { code: "TLS_FAILURE", retryable: false },
  DEPTH_ZERO_SELF_SIGNED_CERT: { code: "TLS_FAILURE", retryable: false },
  ERR_TLS_CERT_ALTNAME_INVALID: { code: "TLS_FAILURE", retryable: false },
  UNABLE_TO_VERIFY_LEAF_SIGNATURE: { code: "TLS_FAILURE", retryable: false },
  SELF_SIGNED_CERT_IN_CHAIN: { code: "TLS_FAILURE", retryable: false },
  "unexpected redirect": { code: "HTTP_REDIRECT", retryable: false },
  COLLECTOR_HTTP_SCOPE_INVALID: { code: "SCOPE_REJECTED", retryable: false },
  COLLECTOR_BATCH_HTTP_SCOPE_INVALID: { code: "SCOPE_REJECTED", retryable: false },
  COLLECTOR_HTTP_LIMIT: { code: "REQUEST_BUDGET_EXHAUSTED", retryable: false },
  COLLECTOR_BATCH_HTTP_LIMIT: { code: "REQUEST_BUDGET_EXHAUSTED", retryable: false },
  COLLECTOR_DEADLINE: { code: "COLLECTOR_DEADLINE", retryable: false },
  COLLECTOR_HOST_BUSY: { code: "HOST_BUSY", retryable: false },
  COLLECTOR_BODY_LIMIT: { code: "BODY_LIMIT", retryable: false },
  COLLECTION_HEALTH_FAILED: { code: "COLLECTION_STATE_FAILED", retryable: false },
};
const safeCodes = new Set<HttpFailureCode>([
  ...Object.values(fixed).map(value=>value.code), "REQUEST_ABORTED", "HTTP_RATE_LIMIT",
  "HTTP_SERVER_ERROR", "HTTP_CLIENT_ERROR", "HTTP_REDIRECT", "UNKNOWN",
]);

export class CollectorHttpError extends Error {
  readonly failure: HttpFailure;
  constructor(failure: HttpFailure) {
    const code=safeCodes.has(failure.code)?failure.code:"UNKNOWN";
    super(code);
    this.failure=Object.freeze({code,retryable:code==="UNKNOWN"||failure.retryable===true});
  }
}

export function classifyHttpFailure(error: unknown, status?: number): HttpFailure {
  if (status !== undefined) {
    if (status === 429) return { code: "HTTP_RATE_LIMIT", retryable: true };
    if (status >= 500) return { code: "HTTP_SERVER_ERROR", retryable: [500, 502, 503, 504].includes(status) };
    if (status >= 300 && status < 400) return { code: "HTTP_REDIRECT", retryable: false };
    return { code: "HTTP_CLIENT_ERROR", retryable: [408, 425].includes(status) };
  }
  // Bounded/cycle-safe inspection; never return a foreign property or message.
  const queue: unknown[] = [error], seen = new Set<unknown>();
  for (let i = 0; i < queue.length && i < 16; i++) {
    const value = queue[i];
    if (!value || typeof value !== "object" || seen.has(value)) continue;
    seen.add(value);
    if (value instanceof CollectorHttpError) return value.failure;
    try {
      const e = value as { code?: unknown; name?: unknown; message?: unknown; cause?: unknown; errors?: unknown };
      for (const key of [e.code, e.message]) {
        if (typeof key === "string" && Object.hasOwn(fixed, key)) return { ...fixed[key] };
      }
      if (e.name === "TimeoutError") return { code: "REQUEST_TIMEOUT", retryable: true };
      if (e.name === "AbortError") return { code: "REQUEST_ABORTED", retryable: false };
      if (e.cause) queue.push(e.cause);
      if (Array.isArray(e.errors)) queue.push(...e.errors.slice(0, 8));
    } catch { /* Untrusted getters are not diagnostics. */ }
  }
  return { code: "UNKNOWN", retryable: true };
}
