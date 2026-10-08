# Task #15: Personalized Notice Subscriptions + Unified Notice Feed MVP

## Contract

- Issue: https://github.com/lgm645/aichive/issues/15
- Product requirement/decision: [SPEC](../../docs/product/SPEC.md) D-06/D-12/D-13/D-17; [database](../../docs/database/RULES.md), [security](../../docs/security/RULES.md) and existing notice contracts.
- Outcome: Guests explore public notices and sources; active authenticated accounts manage private source subscriptions and read only their subscribed notices; verified members request metadata-only sources for capability-scoped review.
- Base commit: d065f7a83572e24ea024159d10ab7da2e972d7cd
- Dependencies: Merged Auth/Profile, Member Verification and Q&A; existing notice ingestion; repository-pinned Node/npm/Supabase CLI; isolated local Docker/Supabase and Edge/Chromium.
- Allowed modification areas: New forward supabase/migrations after 017; src/notices; notice composition/UI under src/app; minimal src/lib/src/sources ingestion/read integration; scoped Auth return paths/proxy; tests/notices and local integration harness extensions; package.json scripts; migration checksum additions; this Task/Evidence/ExecPlan and notice runbook/architecture documentation.
- Forbidden modification areas: SPEC policy changes; migrations 001-017 rewrites; notice ID/URL/first_seen_at changes or deletion; unrelated Auth/verification/Q&A semantics; production credentials/data/infrastructure; scraper engine redesign; operational workflow execution; dependency upgrades; pushed-history rewriting.
- Non-goals: Notification delivery/preferences, AI summaries/classification/recommendations, cross-source semantic dedup, read/unread and bookmark policy, timetable/widgets/extensions, arbitrary crawler targets, production deployment, PR creation/merge/Issue closure.
- Acceptance criteria:
  - AC-1: Preflight establishes clean local main = origin/main = actual GitHub main full SHA, PR #14 MERGED, Issue #13 CLOSED(completed), main quality CI SUCCESS and real Q&A code in main; use actual discovered Issue and new unstacked branch.
  - AC-2: Forward normalized source registry preserves all existing notices/IDs/links/timestamps; active/paused/retired sources retain historical notices/subscriptions and identity on URL changes. Only active sources allow new subscriptions.
  - AC-3: Active confirmed authenticated accounts, including unverified/revoked and community-restricted accounts, can idempotently subscribe/unsubscribe. Server and SQL derive stable account identity. Guests/withdrawn/forged/cross-account access are denied; mappings remain private.
  - AC-4: Canonical four defaults (knu-main, knu-haksa, see, seeai) initialize once for newly created accounts. Pre-feature existing accounts receive an initialized empty set rather than retroactive automatic subscriptions. Later default-set/profile/source changes never overwrite existing preferences. No subscription empty state links source management and all notices.
  - AC-5: Public/all/source/detail and personalized feeds expose explicit safe DTOs with deterministic coalesce(published_at,first_seen_at) DESC, id DESC ordering, bounded pagination and source/category/title filters; personalized filtering is in SQL with no N+1 or shared user cache.
  - AC-6: Existing adapters/upsert/dedup/KST/first_seen_at/link/RSS/cooldown/source-failure contracts are preserved. Safe fixture ingestion shows A/C versus B personalization, re-ingestion/title update identity and no loss on failure.
  - AC-7: Source request decision A: implement canonical verified/unrestricted request metadata, four public statuses with pending cancellation, capability-only review and rejection reason; requester identity stays private; support requires separately trusted repository crawler registration. Submitted URLs never trigger fetch/registration or automatic subscription.
  - AC-8: Withdrawal immediately deletes personal subscriptions/default initialization/write counters; source requests/history remain without requester linkage and existing public notices/Q&A/Auth identity stay intact.
  - AC-9: RLS/grants/empty SECURITY DEFINER search_path/narrow RPC permissions pass negative SQL and actual PostgREST checks. Plain text is inert; unsafe schemes are never rendered, existing exact knu-main internal redirect is preserved; no secrets/config/log/PII in DTOs.
  - AC-10: Source management/detail, my/all feeds, subscription controls/login CTA, pending result/error and empty states work in the production Next build and actual Edge/Chromium guest/A/B/withdrawn workflows, including reload, Korean content/search/pagination and stored XSS.
  - AC-11: Actual isolated Supabase applies/repeats migrations without reset; scratch failure rollback/retry and backup/restore-forward verification preserve notice/account/profile/verification/Q&A data. Subscription concurrency converges safely with one row and no ordinary repeat-click errors.
  - AC-12: Locked install, both audits, typecheck, all tests, build, harness and 52 fixtures, full-range diff/security review, actual provider/ingestion/browser/regressions and exact code/final metadata HEAD CI are recorded. Final local/tracking/remote agree, ahead/behind 0/0, worktree/index/untracked clean.
- Required verification: [safe workflow](../../docs/development/WORKFLOW.md) memory DB for ordinary checks; npm ci --no-audit --no-fund; npm audit --json; npm audit --omit=dev --json; npm run typecheck; npm test; npm run build; npm run check:harness; npm run check:harness -- --fixtures; git diff --check origin/main...HEAD. Separate guarded loopback Supabase/provider/fixture-ingestion/production browser and scratch migration recovery checks; existing Auth/verification/Q&A regression as affected.
- Approval boundaries: Stop only for actual canonical product ambiguity, necessary scope/architecture/production approval, environment/credential blocker, HANDOFF NOW, or implementation-complete candidate. No production access. User expressly excludes Draft PR despite generic workflow. Do not extract/reuse Git credentials for REST following automatic approval rejection; use the authorized existing GitHub browser session and normal Git fetch/push.
- ExecPlan: [15-notice-feed](../../docs/exec-plans/15-notice-feed.md)
- Evidence: ../evidence/15-notice-feed.md

## Product and security decisions

- D-12 requires four defaults for new accounts, general authenticated eligibility, independent my/all/source views and retention of paused/retired history. Existing pre-feature accounts are checkpointed empty to avoid retroactively changing preferences; creation trigger initializes later new accounts atomically.
- Community restriction applies to D-13 requests, not subscriptions. Notice-source management uses explicit `notice_source_manager`, independently of verification-review capability and ordinary verification.
- Source registry contains public metadata only. Repository config remains the sole crawler target/parser authority. Admin metadata URLs and user candidates cannot become network targets. Requests move reviewing -> planned -> supported (registered active source) or rejected with reason; reviewing requester cancellation is separate from the four visible noncancelled statuses.
- No canonical read/unread/bookmark semantics were found; defer those features. Existing browser-local current-page highlighting remains unchanged.
- Same-source identity stays `{source_id}:{external_id}`; no cross-source merging. Missing publication is explicitly observed first-seen, never a fabricated publication time.
- New source/subscription/feed SQL uses the isolated AICHIVE Supabase database containing the same legacy notices table; ingestion keeps its existing PostgreSQL/PGlite driver. A PGlite-only legacy installation continues to work and has no personalized account feature until the migrations/provider are configured.

## Checkpoint

- State: implementing
- Branch: feat/15-notice-feed
- Last remote checkpoint SHA: ced33547a50a83b16db6b55d389a8b33b15cc38d
- Last verified commit SHA: ced33547a50a83b16db6b55d389a8b33b15cc38d (M6 checks; M7 uncommitted-diff observations/repairs explicitly recorded in Evidence).
- Last completed milestone: M6 my/all/source/detail/subscription/request/management UI, native authoritative forms/pending and safe login returns/private proxy; catalog-before-pagination, five focused tests, typecheck/harness/production build PASS.
- Partial milestone: M7 actual provider/fixture ingestion/concurrency (5 groups), production HTTP (3 groups), real 018 rollback and 017 backup/restore-forward through 024 PASS. First Edge run found encoded opaque-ID detail mismatch; route-boundary decode repair and 3 focused cases PASS, temporary diagnostics removed. 024 repairs actual Supabase safeupdate default-set rejection without rewriting 022. Browser and affected regressions remain.
- Next exact action: Rebuild safe production app after the opaque-ID repair, restart only the owned localhost:3100 server, rerun actual Edge suite; fix observed failures, run affected Auth/verification/Q&A regressions, then M8 full checks/code CI/final metadata CI.
- Blockers: none; connected GitHub tools lack repository access, but existing browser session supplies GitHub read/create/CI access and normal Git fetch/push succeeds.
- Checks still required: M7-M8 actual provider/ingestion/browser/recovery/regressions and full current verification; exact code/final CI still required.

## Implementation discoveries

- 2026-10-09: Direct inspected main source contains `src/auth`, verification 008-013 and Q&A 014-017; PROJECT_STATE/architecture baseline narrative is stale and is not feature truth.
- 2026-10-09: Registry is eleven repository-controlled entries in src/sources/config.ts, with no normalized DB entity. db/schema.sql notices use stable text IDs and upsert preserves first_seen_at; feed orders coalesced publication/observation plus ID. knu-main uses `/go/knu-main?doc_no=...&note_div=...`, which must remain allowed exactly.
- 2026-10-09: D-12/D-13/D-17 are HUMAN_APPROVED and sufficiently explicit for defaults, unverified subscriptions, source states and metadata-only requests/capability review (decision A).

Use the [workflow](../../docs/development/WORKFLOW.md). Checkpoint SHA fields record confirmations known before this record, never its own future commit.
