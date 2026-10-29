# ADR0005: Shared request-driven notice refresh

Status: Product policy HUMAN_APPROVED on2026-10-29; concrete implementation proposed by Task #81 for review. Operational activation is separate.

The user requires real collection on an explicit refresh request with a five-second limit. Supersede the saved-data-only manual behavior from #50/#65. Keep safe GET/F5/feed navigation read-only; an authenticated same-origin POST is the explicit request. Verification of student membership is independent and not required for this utility.

Use a server-shared per-source attempt interval of five seconds, an owned finite lease, token-fenced persistence/finalization, and shared host request slots. Do not restart existing in-flight work. The five-second gate is not a promise that every call succeeds or that upstream pacing shorter than cse10s/home5s/others2s is permitted. Failure/backoff and strict source URL/retry/deadline limits remain authoritative.

Retain synchronous bounded collection in the Next Node Route Handler and the existing adapters/upsert. Scope its database driver per asynchronous request; never switch process-wide env/fetch in the web runtime. A server-only runtime URL uses a separate notice-only role inheriting the existing collector's bounded RLS/grants; Actions keeps its own credential. No new public table/raw write authority or paid worker is introduced. Hourly/manual code use the same SQL admission and host pacing.

The explicit enable flag defaults off. Credential/migration/collector-pin provisioning, merge and deployment require their own operational authorization after the reviewed artifact and isolated verification exist. This supersedes the earlier no-web-writer choice only for this scoped manual collector; user/Auth/Q&A/operator data boundaries remain unchanged.
