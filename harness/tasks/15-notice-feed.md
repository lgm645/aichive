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

## Independent-review remediation contract

- Reviewed HEAD: 23f94af598a594e1c7605f0c34591f16d7c5cdc2 on feat/15-notice-feed. Independent review: REVIEW FAIL, BLOCKER 0 / MAJOR 0 / MINOR 2 / NOTE 0; mandatory fixes YES, PR-ready NO.
- Current authorized scope overrides the original implementation allowance: fix only M1 opaque source-ID preservation and M2 source-detail heading overflow, with focused notice regressions and this Task/Evidence. Migrations 001-024, schema/RPC/policy definitions, SPEC, dependencies/lockfile and unrelated Auth/verification/Q&A behavior are frozen; no migration 025. Stop before any necessary schema/scope expansion.
- R-1: Preserve source-ID code points throughout public/own reads, subscription actions, source filters, manager metadata/state/defaults, request links, RPC arguments and dynamic-route decoding. No trim, NFC/NFKC or case fold for IDs; human display/search text keeps its existing normalization. Actual distinct NFC/NFD Supabase rows must remain independently readable, subscribable, removable, filterable and manageable through direct RPC, production HTTP and native browser forms.
- R-2: Reproduce the reviewed source-title overflow before changing CSS. A scoped heading class must show the entire long title at 390px for guest/member/manager with documentElement.scrollWidth <= documentElement.clientWidth. Check normal ASCII source routes and the existing management heading without global wrapping changes.
- R-3: Preserve REVIEW FAIL history; mark M1/M2 RESOLVED only after actual Supabase, HTTP and Edge checks PASS. Re-run required locked local verification and audit the remediation range for frozen files/unsafe artifacts. Obtain CI SUCCESS on the exact remediation code SHA and exact final metadata HEAD; preserve history through scoped commits/pushes. No PR, merge, Issue close or deployment. Final next action: fresh-context re-review of Issue #15.

## Review finding disposition

- M1 (MINOR), RESOLVED after observed isolated provider/HTTP/Edge PASS: mySource and other source-ID mutation paths incorrectly used text(), which applies NFC and trim. All affected subscription/manager/form/default-list arguments now use the existing opaqueId(); correct public/filter/route paths were audited and retained. Distinct NFC/NFD rows, direct RPC, independent and coexisting subscriptions, selective unsubscribe, source filters, manager state/defaults/request linkage and cross-account denial pass. Human text validation and SQL/schema remain unchanged.
- M2 (MINOR), RESOLVED after observed production Edge PASS: source detail h1 lacked the scoped wrapping already available to cards/h2. The reviewed build reproduced clientWidth 390 / scrollWidth 429 for guest and manager. A sourceTitle class now wraps that h1 only; 120-character unbroken titles at 390px show complete text with scrollWidth/clientWidth 390/390 for guest/member/manager. Existing management h2 and normal cse source routes also fit without additional CSS changes.
- These are implementation remediation dispositions, not a new independent-review PASS or PR-ready approval. Original REVIEW FAIL and all historical evidence remain retained.

## Product and security decisions

- D-12 requires four defaults for new accounts, general authenticated eligibility, independent my/all/source views and retention of paused/retired history. Existing pre-feature accounts are checkpointed empty to avoid retroactively changing preferences; creation trigger initializes later new accounts atomically.
- Community restriction applies to D-13 requests, not subscriptions. Notice-source management uses explicit `notice_source_manager`, independently of verification-review capability and ordinary verification.
- Source registry contains public metadata only. Repository config remains the sole crawler target/parser authority. Admin metadata URLs and user candidates cannot become network targets. Requests move reviewing -> planned -> supported (registered active source) or rejected with reason; reviewing requester cancellation is separate from the four visible noncancelled statuses.
- No canonical read/unread/bookmark semantics were found; defer those features. Existing browser-local current-page highlighting remains unchanged.
- Same-source identity stays `{source_id}:{external_id}`; no cross-source merging. Missing publication is explicitly observed first-seen, never a fabricated publication time.
- New source/subscription/feed SQL uses the isolated AICHIVE Supabase database containing the same legacy notices table; ingestion keeps its existing PostgreSQL/PGlite driver. A PGlite-only legacy installation continues to work and has no personalized account feature until the migrations/provider are configured.

## Checkpoint

- State: ready-for-review
- Branch: feat/15-notice-feed
- Last remote checkpoint SHA: 5eb79ea625a33255ae20796ef24a3671082c0d69
- Last verified commit SHA: 5eb79ea625a33255ae20796ef24a3671082c0d69 (M1/M2 actual regression matrix and required local verification PASS; exact remediation code Harness quality CI SUCCESS).
- Last completed milestone: M1/M2 remediation, all required local checks and exact code CI SUCCESS at https://github.com/lgm645/aichive/actions/runs/37874280398. Provider six groups, production HTTP four, Edge seven; 106 tests across 34 files; both audits zero; typecheck/build/harness 8/52 PASS; thirteen-file remediation and full main-range diff/security audit PASS. All 24 migrations and frozen areas unchanged from reviewed HEAD. See Evidence for retained REVIEW FAIL and RESOLVED dispositions.
- Partial milestone: none in implementation. This separate final Task/Evidence metadata checkpoint still requires its resulting exact HEAD CI SUCCESS before executor stop; old 23f94af CI is historical only.
- Next exact action: fresh-context re-review of Issue #15
- Blockers: none; connected GitHub tools lack repository access, but existing browser session supplies GitHub read/create/CI access and normal Git fetch/push succeeds.
- Checks still required: fresh-context re-review of Issue #15. Before stopping, the executor must push this metadata snapshot, confirm its exact full HEAD CI SUCCESS and final local/tracking/actual remote equality, ahead/behind 0/0 and empty worktree/index/untracked. That resulting SHA/run is recorded after actual confirmation in the open Issue and final report, avoiding a self-referential metadata commit.

## Review handoff

Start from the authoritative remote branch head and Issue #15's remediation candidate/CI links. Compare both the immutable main base and the reviewed HEAD above to that head; read the contract, canonical policy and Evidence independently of implementation chat. Reproduce M1/M2 and affected acceptance/security checks. Review remains FAIL until fresh-context re-review decides otherwise; executor RESOLVED dispositions do not grant PR-ready status. No PR was created, and Issue #15 stays open. The final metadata commit changes only Task/Evidence and requires its own exact full-SHA quality run. Owned production test server and Supabase are stopped with the DB backup volume retained; disposable Edge profiles and generated fixture rows/accounts were cleaned. Follow the notice runbook to independently provision the isolated test environment.

## Implementation discoveries

- 2026-10-09: Direct inspected main source contains `src/auth`, verification 008-013 and Q&A 014-017; PROJECT_STATE/architecture baseline narrative is stale and is not feature truth.
- 2026-10-09: Registry is eleven repository-controlled entries in src/sources/config.ts, with no normalized DB entity. db/schema.sql notices use stable text IDs and upsert preserves first_seen_at; feed orders coalesced publication/observation plus ID. knu-main uses `/go/knu-main?doc_no=...&note_div=...`, which must remain allowed exactly.
- 2026-10-09: D-12/D-13/D-17 are HUMAN_APPROVED and sufficiently explicit for defaults, unverified subscriptions, source states and metadata-only requests/capability review (decision A).

Use the [workflow](../../docs/development/WORKFLOW.md). Checkpoint SHA fields record confirmations known before this record, never its own future commit.
