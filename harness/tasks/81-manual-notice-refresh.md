# Task #81: Request-driven notice collection

## Contract

- Issue: https://github.com/lgm645/aichive/issues/81
- Product requirement/decision: User explicitly approved real collection on manual refresh with a five-second limit on 2026-10-29; supersedes saved-data-only manual refresh in Task #50/#65. Interpret the minimum interval per source, shared by all users; stricter upstream host pacing remains.
- Outcome: Active signed-in users can request collection of current known sources; server performs eligible bounded collection, persists results and refreshes feeds with truthful per-source feedback.
- Base commit: 9b334c897ca1a22151c3c14489d8b26f41a64c17
- Dependencies: Pinned runtime/lockfile, existing source adapters, Auth/notice RPCs and local integration stack.
- Allowed modification areas: src/app/api/refresh, src/app/notices, src/notices refresh-specific modules, src/platform/notices, src/sources/run.ts and new bounded collection modules, src/lib/db.ts and http.ts, scripts/collect-hourly.ts; new forward migration/hash entry; relevant tests; .env.example; matching Task/Evidence/ExecPlan, ADR and scoped operation/architecture/database/security docs; ignored .recon/qa81.
- Forbidden modification areas: Existing migration bytes/hashes; source adapters/config URLs; Auth/Q&A/user-data policy; other operational workflows; notice_all; unrelated primary checkout; dependency upgrades; hosted credentials/data/configuration.
- Non-goals: New paid service, new source/backfill/detail fetch, automatic collection on browser GET/F5, production scraping/testing, merge/deployment/activation.
- Acceptance criteria:
  - AC-1: Explicit refresh POST requires verified active Auth identity and same origin; member verification is not required. GET/F5 stays read-only. Targets derive from server-approved active registry and requested feed scope, never a submitted URL.
  - AC-2: Atomic cross-process per-source admission enforces five seconds between attempt starts and one live attempt. Manual/hourly paths share admission; expired ownership cannot persist/finalize stale results. Failure retains last success and saved notices.
  - AC-3: Exact approved first-list URLs only, bounded retries/size/deadline, no redirects, shared per-host pacing/Retry-After. No process-global fetch/env mutation in the web path. Runtime writer is a separate server-only, least-privilege notice role and an explicit enable gate.
  - AC-4: UI states distinguish real completion, no new notices, partial/total failure, cooldown/in-flight and unavailable service. Preserve page/filter/context and personal-feed isolation. No false fresh-success claim after denial/failure.
  - AC-5: Existing immutable notice IDs/first_seen/date/upsert/feed contracts survive; stale #79 assertions align with final behavior. Observe offline checks, actual isolated SQL contention/permissions and focused local HTTP/browser behavior; no live school requests.
  - AC-6: Document migration, new runtime role/secret and synchronized collector-pin activation/recovery. Complete reviewable source and evidence before any separate operational approval.
- Required verification: npm ci as installed; DB_DRIVER=pglite PGLITE_DATA=memory:// DATABASE_URL absent NEXT_TELEMETRY_DISABLED=1 npm run verify; focused guarded local PostgreSQL/HTTP/browser checks using synthetic network responses.
- Approval boundaries: User approves this implementation/product-policy change. No hosted migration, credential provisioning, collector pin change, real scraping, merge or deployment is included. Use existing modular monolith boundaries; ADR0005 records the concrete implementation.
- ExecPlan: ../../docs/exec-plans/81-manual-notice-refresh.md
- Evidence: ../evidence/81-manual-notice-refresh.md

## Checkpoint

### Operational authorization addendum — 2026-10-29

The user explicitly requested: "운영 사이트에도 반영, PR 검토 후 DB 변경·수집 전용 계정 설정·배포까지 진행". This supersedes the initial implementation-only exclusions for this bounded rollout. Authorize review/merge of PR82, AICHIVE-only forward migration and separate manual collector LOGIN/secret provisioning, coordinated hourly pause/pin/resume, Vercel production environment/deployment and bounded live verification on the existing registered sources. No notice_all access, account/proof/private-data mutation, credential disclosure, new paid infrastructure, source expansion or destructive recovery is authorized. Record public counts and non-identifying preservation fingerprints, never raw private rows. Disable manual collection and pause the hourly job while incompatible code/schema could overlap; recover by preserving data and disabling the new manual gate. Required hosting connection must be confirmed before secret delivery/activation.

- State: ready-for-review
- Branch: feat/81-manual-notice-refresh
- Last remote checkpoint SHA: 43985da03032d0b29406d4baba1623191e9e18d3
- Last verified commit SHA: d2a8addc70a41890798ac138a8addcc5999dd6fa
- Last completed milestone: Safe full verify passed306 tests/build; Linux CI passed on d2a8add. Actual tracked SQL/HTTP checks passed; synthetic accounts/rows removed, runtime role reset to NOLOGIN with password removed. Final test-only cleanup also verified. Scope/old migrations unchanged outside the allowlist.
- Next exact action: Complete current full-range PR review and release documentation; confirm hosting connection, then approved coordinated DB/collector/web rollout using NOTICE_COLLECTION.md.
- Blockers: Final repeat browser smoke unavailable because local browser use is disabled in Work settings; earlier success/failure/countdown/filter browser observations plus final UI tests are recorded. No implementation blocker.
- Checks still required: Current review/release documentation, resulting final-head CI, approved hosted migration/role/pin/activation and bounded live verification. Vercel plugin connection pending; no raw secrets requested.

## Implementation discoveries

- Existing hourly collector globally wraps fetch in its dedicated CLI process; a web request must instead inject its fetch and database context.
- Existing collection-health begin function overwrites the previous token without cooldown. Health records alone do not provide shared admission.
- Existing writer role has one connection and belongs only to Actions. A separate inheriting notice-only runtime role avoids copying its credential into the app; runtime configuration stays gated until reviewed provisioning.
- Current host pacing is cse10s/home5s/others2s. The approved five-second source gate does not shorten those upstream limits.
