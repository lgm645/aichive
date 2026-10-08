# Task #13: Q&A Knowledge Archive

## Contract

- Issue: https://github.com/lgm645/aichive/issues/13
- Product requirement/decision: [SPEC](../../docs/product/SPEC.md) D-03/D-06/D-07/D-08, with D-02/D-04 withdrawal/revocation invariants.
- Outcome: Guests and members can search/read a durable public archive; active verified unrestricted members can create categorized questions and multiple typed answers through trusted server/DB identity. Withdrawal/revocation preserves published content and creation-time public attribution.
- Base commit: 60e5dfbf5143f7485a9e694db704214319904f94
- Dependencies: merged Issue #9 stable account/Auth foundation and Issue #11 member verification; existing local Supabase/Docker and Node pins.
- Allowed modification areas: new `src/qna/` and `src/platform/qna/`; Q&A Next routes/components/styles/navigation/proxy composition; narrow Auth public identity/archive-reservation and Q&A return-path integration; forward `supabase/migrations/` after 013; focused tests/runners/hash manifest/package scripts; Supabase runbook; this Task/Evidence/ExecPlan.
- Forbidden modification areas: `docs/product/SPEC.md`; migrations 001-013; notice schema/persistence/scrapers/feed/RSS/redirect/cooldown contracts; production credentials/data/infrastructure; dependency upgrades; unrelated Auth/verification policy or proof retention changes.
- Non-goals: this slice does not complete every first-launch feature. No edit/revision, user delete endpoint/RPC, private/anonymous Q&A, changed tags/ratings, acceptance/helpful, reports/moderation, subscriptions, notifications, AI, embeddings, vector DB, timetable, PR, merge, Issue closure or deployment. No arbitrary attachments; D-08's required official evidence image is the sole attachment scope.
- Product invariants: category required; each answer has exactly one of the three canonical types; official answers require an image and source description, experience answers require a period; same-author/self answers allowed; no question auto-close; all content plain text; immutable public IDs; one question per answer; author references stable `account_id` with RESTRICT, never provider-only or cascade.
- Authz/privacy invariants: trusted Auth identity plus confirmed email, active lifecycle, verified membership and existing `restricted=false` axis; no privilege implied by admin capability. Public DTO contains only content/public IDs/times/metadata and nickname/cohort/withdrawn attribution plus request-specific ownership boolean. No account/Auth UUID, email, real name, full student number, capability or proof data in public DTO. Raw SELECT/INSERT/UPDATE/DELETE and client identity forgery denied. Per-account atomic configurable write throttles apply to direct RPC too.
- Acceptance criteria:
  - AC-1: Guest/unverified list/detail/answers/search/category filter work with bounded deterministic server pagination and Korean fixtures; list queries have no network N+1.
  - AC-2: Verified active unrestricted users create normalized categorized questions; malformed/oversized/unknown fields and forged identity deny; own content is identifiable without public account IDs.
  - AC-3: Verified users create multiple answers, including self/same-user answers, with valid D-08 type metadata and official evidence; nonexistent question denies and concurrency preserves all answers.
  - AC-4: Guest/unverified/revoked/restricted/withdrawn/unconfirmed users deny both writes; actual PostgREST/raw table/RPC/Storage bypasses and ordinary admin do not elevate access.
  - AC-5: No ordinary UPDATE/DELETE grants or mutation RPCs. Withdrawal/provider cleanup and revocation preserve content, historical cohort/nickname and stable FK; retained names cannot be reused.
  - AC-6: Q&A list/create/detail UI handles login, verification, restriction, success/error and pagination; stored malicious text remains inert in actual browser; no private identity leaks through DTO/HTML.
  - AC-7: Only forward migrations; actual isolated PostgreSQL/CLI apply/repeat/failure/recovery preserve pre-existing notice/account/profile/reservation/verification data; old hashes remain exact.
  - AC-8: Required local checks/audits, isolated Supabase and production-browser cases observed and recorded against tested code; executor security inspection complete; exact code/final metadata HEAD CI success and clean local/tracking/actual remote candidate.
- Required verification: pinned Node 24.11.1/npm 11.6.2; `npm ci --no-audit --no-fund`, full/production JSON audits, harness plus fixtures, typecheck, all discovered tests, production build, complete `origin/main...HEAD` whitespace check. Ordinary checks use explicit PGlite memory/unset notice DATABASE_URL/no scraping. Actual integration uses guarded dedicated loopback Supabase and synthetic fixtures only; actual production Next/Edge browser, Korean search, negative authorization/Storage/XSS, withdrawal/revoke and scratch migration/recovery required. Observe exact code-head and final metadata-head Harness quality CI.
- Approval boundaries: unresolved product-policy ambiguity affecting the core, environment/credential blocker, required scope/architecture/production access approval, or HANDOFF NOW; continue across checkpoints. User explicitly overrides workflow's early Draft PR step: do not create a PR.
- ExecPlan: [13-qna-archive](../../docs/exec-plans/13-qna-archive.md)
- Evidence: ../evidence/13-qna-archive.md

## Checkpoint

- State: ready-for-review
- Branch: feat/13-qna-archive
- Last remote checkpoint SHA: ff513239313496815fc37facd9b7f1744702bd08 (scoped remediation code pushed; local/tracking/actual remote equal, ahead/behind 0/0 and clean state confirmed).
- Last verified commit SHA: ff513239313496815fc37facd9b7f1744702bd08 (exact remediation code Harness quality CI run 37792885947 SUCCESS, every job/step successful; full local and actual integration evidence below).
- Last completed milestone: Mandatory decode MAJOR repaired and actual Supabase/production Edge confirmed: provider seven, HTTP five, browser seven groups PASS; all 88 tests/26 files, audits zero, typecheck/build/harness seven contracts/52 fixtures PASS. Exact code CI and complete diff/security inspection PASS. NOTE 1 remains non-blocking/unresolved; independent re-review still required.
- Next exact action: fresh-context re-review of Issue #13.
- Blockers: none.
- Checks still required: fresh-context re-review of Issue #13. This Task/Evidence/ExecPlan-only checkpoint's own final metadata HEAD CI and clean local/tracking/actual remote must be confirmed before executor stop and recorded in the Issue #13 final checkpoint comment/Actions (the resulting SHA cannot be recorded inside itself). No PR, merge, Issue closure or deployment is authorized.

## Mandatory review remediation

- Reviewed HEAD above failed one MAJOR: the exact eight-byte PNG signature was published with has_evidence=true/HTTP 200 while Edge decode failed/naturalWidth=0. Cheap MIME/size/signature checks do not establish D-08's viewable evidence.
- Authorized scope is bounded server full pixel decoding with actual format/MIME and dimension/pixel checks, original byte preservation, a safe image validation message, focused unit/live HTTP/provider/browser regressions and current Task/Evidence/runbook. Reuse locked sharp 0.35.5 already supplied by Next; no new dependency or format.
- Add AC-9: signature-only/truncated/corrupt PNG/JPEG, declared format mismatch and excessive bytes/dimensions/pixels deny before evidence slot/object/answer publication; valid PNG/JPEG retain exact bytes and actually decode/render in production Edge. Do not resolve the MAJOR until actual Supabase and browser observations pass.
- Forbidden: Auth/gates/DTO/search/pagination/RLS/Storage authorization redesign; migrations 001-017, schema/SPEC/dependency policy changes; cleanup scheduler/worker. NOTE 1 (private abandoned evidence after failed compensation has no automatic cleanup) stays non-blocking, unresolved operational follow-up.

## Implementation discoveries

- 2026-10-08: actual GitHub PR #12 merged at the immutable base; Issue #11 closed completed; exact main Harness quality CI success. Old `feat/11-member-verification` remote branch absent. Public scraper schedule failures are pre-existing, unrelated and not rerun.
- SPEC requires category and answer type/evidence beyond the prompt's smallest example; include them. Category taxonomy is a technical design choice explicitly left to follow-up design. Private/secret/anonymous Q&A is expressly excluded by D-07, not an unresolved visibility policy.
- Canonical D-07 approves editing/revisions and pre-first-answer deletion at product level. This bounded create/read slice exposes neither edit nor delete; it does not revoke those future rights. **editing deferred pending canonical policy** for detailed semantic revision/topic-change enforcement and a separate implementation contract. D-09 information status is specified but a separate interaction feature, not a fake tag in this slice.
- Auth private `operational_restrictions.restricted` is the current restriction axis. `archive_identity.public_attribution` starts unknown, and provider cleanup must never infer absence. Publication can establish retained attribution; historical nickname reservations need a forward integration because current nickname claims have one row per account.
- Architecture/PROJECT_STATE orientation prose predates actual Auth/verification source; source/migrations/tests and merged GitHub are the authoritative implemented baseline.

Use the [workflow](../../docs/development/WORKFLOW.md). No previous conversation is required.
