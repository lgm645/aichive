# Task #9: Auth / Account / Profile foundation

## Contract

- Issue: https://github.com/lgm645/aichive/issues/9
- Product requirement/decision: [canonical SPEC](../../docs/product/SPEC.md) D02/D03/D04/D05/D06/D07/D17 and later human-approved Issue #9 implementation/nickname decisions below. SPEC remains unchanged.
- Outcome: Email/password ownership-confirmed identity, session/recovery, required nickname/profile, withdrawal and server/RLS private-data boundaries. Continuous M1-M6 implementation is now authorized after the three-document preparation checkpoint.
- Base commit: 02d7d38ad02bfb75ada6743d7c2152b4cbea609f
- Dependencies: PR #8 MERGED/Issue #7 CLOSED and main production audit total 0. Architecture/nickname choices are HUMAN_APPROVED. Local isolated Supabase is preferred; absent stack blocks only actual integration checks.
- Allowed modification areas: FIRST CHECKPOINT: exactly this Task, matching Evidence, ExecPlan. AFTERWARDS: src/auth/**, necessary src/platform/**, scoped src/app/(auth)/**, account/**, auth/**, api/account/**, src/proxy.ts and minimal root composition; supabase/config.toml, supabase/migrations/*.sql and isolated SQL/tests; tests/auth/** and scripts/test.mjs discovery; minimal package.json discovery/explicit opt-in local integration script/approved @supabase/supabase-js and @supabase/ssr plus lockfile; human-authorized exact project Supabase CLI devDependency, supabase/.gitignore and tests/auth/integration/** isolated stack/browser helpers; placeholder .env.example; approved Auth ADR and minimum architecture/database/security docs. No parallel migration history.
- Forbidden modification areas: Canonical SPEC/prior Task-Evidence history; existing notice/scraper/adapters/feed/RSS/link/cooldown behavior; collection/deployment workflows; production/notice_all credentials/data. No unrelated upgrade/refactor, new privilege, feature PR/deployment, force push/force-with-lease, pushed amend/rebase.
- Non-goals: Proof upload; Verification Reviewer UI; full member-verification/application processing; notice subscriptions; Q&A implementation; timetable/course/snapshot; source requests; notifications; deployment. Existing public refresh hardening is separate scope.
- Acceptance criteria:
  - AC-0: Preparation identifies actual main/Issue/security truth, code/DB/Auth gaps, policy guards, approval boundaries, implementation milestones and continuation fields; writes only the three allowed records and starts no feature implementation.
  - AC-1: Email/password signup and ownership confirmation work with a valid non-school email. Email confirmation never grants member verification. No required social login or new eligibility policy.
  - AC-2: Login/logout/password reset and verified server sessions work; malformed/expired/replayed callbacks and forged identity are rejected, redirects constrained, recovery responses avoid account enumeration, and administrator password viewing/arbitrary reset is absent.
  - AC-3: Owner profile/onboarding requires nickname; approved validation and atomic DB uniqueness cover active/reserved names and concurrent creation/change. Public identity contains only permitted nickname/trusted cohort/withdrawn display; no public email/real name/full student number/raw proof or new public profile directory.
  - AC-4: Server and DB deny guest/other-user private account/profile operations and client changes to owner/verification/restriction/capability fields. Logged-in unverified owners retain SPEC-permitted profile operations; cohort/year never grants a role. Account lifecycle, current verification, future application status and restriction remain distinct.
  - AC-5: Self-withdrawal denies new login/activity and use of already-issued sessions at both app and DB boundaries. Retryable provider/private-data cleanup does not cascade-delete future public attribution. Names with retained attribution remain reserved; names without it can be released after completed privacy cleanup. No proof processing or new retention policy.
  - AC-6: Forward schema transitions, repeat apply/retry, checksum/transaction handling, existing-notice preservation and rollback/recovery are verified on isolated data. Auth runtime does not apply DDL. Minimum grants/RLS ship with the first user-owned schema, before routes expose it.
  - AC-7: New tests are actually discovered; identity/lifecycle/nickname concurrency and denied-access cases run, including actual non-owner DB roles and isolated provider/mail session integration. Memory PGlite and mocked provider tests do not substitute for live isolated Auth/RLS evidence.
  - AC-8: Required harness/52 fixtures/typecheck/tests/build and relevant security/integration checks pass; final-head CI and independent/human reviews are recorded before ready/merge. Scoped commits are pushed/confirmed and handoff is recoverable only after separate authorization.
  - AC-9: Nickname display/key/allowed characters use one complete version-pinned Unicode 16 authority in app and every DB mutation; raw ordinary JWT cannot bypass canonical UNIQUE. Forward 007 preserves 001-006, detects active/reserved existing collisions and atomically rolls back unchanged data. Actual reviewer reproduction/rejection, broad app/DB equivalence, direct JWT, concurrent winner/loser preservation, reserved collision and affected provider/SSR/RLS/withdrawal regressions are required.
- Required verification: Node [.node-version](../../.node-version) 24.11.1; npm ci; ordinary checks with DB_DRIVER=pglite, PGLITE_DATA=memory://, DATABASE_URL unset/empty, NEXT_TELEMETRY_DISABLED=1. npm run check:harness; npm run check:harness -- --fixtures (52 actual fixture passes); npm run typecheck; npm test; npm run build; git diff --check and exact-scope checks. Provider/mail/migration/RLS checks use a separately confirmed isolated target and non-owner roles; no production or scraping. Planned detailed tests/commands are in the ExecPlan.
- Approval boundaries: Human has approved implementation and decisions below. Routine technical choices are autonomous. Stop for HANDOFF NOW, genuinely new required product policy, real credential/destructive/production/security blocker, major scope expansion or implementation-complete candidate. Milestone completion is not a stop condition; local-stack absence blocks only integration checks.
- ExecPlan: [9-auth-account-profile](../../docs/exec-plans/9-auth-account-profile.md)
- Evidence: ../evidence/9-auth-account-profile.md

## Product policy guards

- D02: Email/password and email ownership verification; school email not required; member verification is separate; no automatic recovery without the signup email; explicit logout and self-withdrawal.
- D03: Required nickname; active/reserved uniqueness; trusted cohort and private email/real name/full student number. Later Issue #9 human decision specifies no MVP nickname cooldown; preserve SPEC text and record that direction here.
- D04/D06/D17: Current member verification, application processing, restriction, ownership and explicit admin capability are separate axes. No freshman/senior role, automatic member approval or blanket admin access. This slice cannot perform verification or moderation.
- D05/D07: Withdrawal invalidates access; future Q&A attribution is preserved. Pending proof and decision-specific retention belong to the later verification task. D05's maximum 90 days applies to minimal verification audit only, never an invented global email/profile-retention deadline.
- Reservation follows actual retained attribution, not a universal perpetual hold. Nickname details are approved below; no new retention period or universal perpetual reservation is introduced.

## Security boundaries and role/action/resource matrix

| Actor / situation | Resource/action | Required boundary |
| --- | --- | --- |
| Guest | Signup/confirmation/recovery inputs | Validate, constrain redirects, rate-limit according to approved technical design; no private profile/account read/write |
| Logged-in email-confirmed owner, member-unverified | Own profile/nickname and own withdrawal | Verified server identity + ownership + current lifecycle + least-privilege RLS; no member-verification prerequisite invented |
| Other user, including verified member | Another account's private data or mutation | Deny at server and actual non-owner DB role; no privilege from verification/cohort |
| Any client | Set member verification, restriction, admin capability, owner ID or trusted cohort | Deny; ignore/reject mass assignment and user-editable token metadata |
| Withdrawn identity / stale JWT | Login, private reads/writes or new account activity | Current authoritative lifecycle denies immediately even while a provider access token remains valid |
| Future capability holder | Verification/admin action | No generic bypass or UI in this task; define later feature-specific contracts |
| Guest/consumer | Public identity | Minimal identity projection for approved content integration only; no email/private fields or new browsable profile directory |

Use server routes/actions as composition only. Features expose public interfaces; platform does not depend on features or Next routes. Client components never import server DB/credential code. Privileged provider administration is confined to a narrowly audited lifecycle adapter, not general user CRUD. Per-user/session responses must not use the existing globally cached notice-query path.

## Milestone plan

1. DB/Auth foundation: approved ADR and integration/role/migration design; additive account/profile/nickname foundation with minimum grants/RLS, typed provider boundaries and isolated apply/retry/recovery tests.
2. Signup/login/session/password reset: email/callback/UI/server flow, verified cookies/current-account gate, safe errors and recovery tests.
3. Profile/nickname: approved user-facing rules, owner profile/onboarding, concurrent unique claim/change/reservation and public projection.
4. Account lifecycle foundation: withdrawal, app/DB denial, provider revocation and retryable privacy cleanup, future attribution/reservation contract.
5. RLS/authz/security tests: complete access matrix and actual non-owner DB/provider negative tests; tests begin in M1 and are not deferred until this milestone.
6. Full verification and handoff checkpoint: applicable complete suite, CI, scoped remote checkpoint and reviews. No deployment.

Detailed paths, sequencing, rollback and check applicability live in the ExecPlan. M1-M6 implementation and the scoped MAJOR-2 live validation are a review candidate with ordinary/model and actual isolated integration verification. Fresh-context re-review and human acceptance remain outstanding.

## Team handoff rules

- Intended continuation: initiating executor -> teammate executor -> initiating executor, on this same feature branch. One active writer at a time; transfer ownership explicitly in the Issue/PR before another executor edits. Do not encode device identity in records.
- No force push, no amend/rebase of pushed commits. Do not silently reset/rewrite the shared branch; coordinate main integration without rewriting published history.
- Before an authorized handoff: update checkpoint/evidence, validate scope, create a scoped commit, push, then compare full local/tracking/actual remote SHAs and clean state. A record cannot contain its own future commit SHA.
- Receiving executor reads Issue, this contract, plan and canonical rules; fetches/checks out the branch, compares the actual remote checkpoint and inspects worktree/index before editing; provisions only its isolated safe environment and re-runs applicable checks.
- First confirm the authorized three-document remote checkpoint; then push/confirm each natural milestone. Actual remote branch head is authoritative.
- Current remote checkpoint fields describe confirmations known before writing. Do not replace historical evidence or claim application acceptance from file existence/harness PASS.

## Review finding disposition (review target 697562202b8a8d6f346cf6cb90ac150b8b9873c5)

- Independent review verdict: REVIEW FAIL; 0 BLOCKER, 2 MAJOR, 1 MINOR, 1 NOTE. This executor fixes those findings only; no PR/merge/deployment authorized.
- MAJOR-1 cleanup starvation: RESOLVED. Immutable forward migration 006 claims a fair batch with SKIP LOCKED/five-minute leases. Prior 101/205-job model regressions PASS; actual PostgreSQL now verifies 206 disjoint selections across concurrent 100/100/6 batches, lease expiry/retry, explicit held-row SKIP LOCKED and idempotent retained-reservation completion.
- MAJOR-2 actual Supabase integration: RESOLVED by observed provider, production HTTP/SSR/proxy, installed Edge browser and actual PostgreSQL/CLI migration suites on the dedicated Docker local stack. Canonical 001-006 apply/repeat; signup/mail confirmation/login/logout/recovery/elapsed provider expiry; ownership/privilege/non-owner-role denial; nickname contention; withdrawn stale cookies/JWT; cleanup concurrency/locks/leases; failed migration rollback/retry and backup/restore PASS. Evidence distinguishes real provider data from synthetic scratch auth/attribution, forced cookie expiry and aged DB grants. No production/notice_all access or policy/source/migration change.
- MINOR-1 notice restore: RESOLVED. A meaningful synthetic notice is inserted before Auth migrations/backup; all fields, including stable source/external id and first_seen_at, match after migration and restore. Existing notice schema/behavior unchanged.
- NOTE-1 final HEAD CI: RESOLVED at the confirmed live-validation checkpoint 656ebf0b5ac9543a1e04ac9f90a3460bb0d3f2ff: [exact-head Harness quality SUCCESS](https://github.com/lgm645/aichive/actions/runs/37622981259), all required steps successful. This two-record metadata follow-up must also receive its own exact-head SUCCESS after push before closeout; its future SHA/result is not recorded here. Previous CI records remain historical.

## Nickname normalization re-review (target 51e50bac8df618f0ce33486532dbe7a86885e81d)

- Verdict: REVIEW FAIL; 0 BLOCKER, 1 MAJOR, 0 MINOR, 0 NOTE; PR-ready NO. Previous cleanup starvation, actual Supabase integration, notice restore and final-head CI findings remain RESOLVED; their historical observations/fixes are preserved. Incoming metadata exact-head CI is [SUCCESS run 37623497316](https://github.com/lgm645/aichive/actions/runs/37623497316).
- New MAJOR: Unicode NFKC canonicalization uniqueness bypass. Node Unicode 16 NFKC and PostgreSQL 17 built-in normalization differ; the fixed 1557 case-fold mappings are not the cause. Actual ordinary-JWT 00/outlined-zero duplicate confirmed before fix.
- Authorized choice: Option B, complete hash-pinned Unicode 16 UCD and UAX15 NFKC/default C-F fold/NFKC in app/DB. Raw RPC remains authenticated/owner-checked but independently canonicalizes from pinned data; no client key or new service/admin profile boundary. Reject example-only denylist, ASCII restriction and app-only uniqueness checks.
- Forward migration: 007, new canonicalizer/functions and safe active/reserved rekey under table locks, collision detection before updates and complete transactional rollback. 001-006 immutable. Normal user profile CRUD and existing RLS are preserved.
- Current disposition: RESOLVED by actual exploit rejection, full actual DB official conformance (37505 inputs, zero mismatch), accepted corpus 35020 actual authenticated-role mutations with zero app/DB mismatch, direct JWT/claim concurrency/reservation/007 conflict rollback and affected critical production HTTP/browser plus ordinary regression PASS. Code checkpoint 8de0903a1045b9706cd857e0a6bbf0bd357deaee exact-head CI SUCCESS run 37636404811; this Task/Evidence-only metadata follow-up must receive its own final-head CI before closeout. Fresh-context final re-review/human acceptance pending.

## Checkpoint

- State: ready-for-review
- Branch: feat/9-auth-account-profile
- Last remote checkpoint SHA: 8de0903a1045b9706cd857e0a6bbf0bd357deaee (normalization code/test/data/migration/records checkpoint confirmed local/tracking/actual remote equal, 0/0 CLEAN; only Task/Evidence confirmation follows, actual branch ref is authoritative)
- Last verified commit SHA: 8de0903a1045b9706cd857e0a6bbf0bd357deaee (local actual/unit/ordinary source equality PASS; exact-head GitHub CI SUCCESS run 37636404811, installation/Harness/types/default tests/build all success)
- Last completed milestone: New NFKC MAJOR resolved, all actual/general verification PASS, scoped clean remote checkpoint and exact code-head CI SUCCESS
- Next exact action: fresh-context final re-review of Issue #9
- Blockers: none; all mandatory actual normalization/integration checks observed PASS. Dedicated local stack stopped preserving data, fixture users/accounts/scratch DBs and owned processes removed
- Checks still required: This Task/Evidence-only follow-up must be committed/pushed/clean remote-confirmed and receive its own exact metadata HEAD CI SUCCESS before closeout; then fresh-context final re-review/human review. No PR/merge/deployment
- Implementation status: NORMALIZATION_MAJOR_RESOLVED_VERIFICATION_PASS; previous four findings remain RESOLVED; code checkpoint exact-head CI SUCCESS, final metadata head CI still required. Not acceptance-complete/PR-ready/merge-ready/released
- Handoff status: One executor, no handoff. Stop after clean checkpoint/final-head CI with the next action above

- Completed milestones: Prior M1-M6/actual integration and previous review fixes preserved; new systemic nickname authority and all mandatory actual/general verification complete
- Current/in-progress milestone: Final Task/Evidence-only metadata confirmation and its own exact-head CI; no further source change
- Completed portions of current milestone: Unicode 16 full dataset/generator/template, new 007 transactional transition, complete conformance/35020 actual mutation corpus, genuine JWT denial/concurrent/reserved/owner HTTP-browser/RLS/withdrawal proofs
- Checks completed: npm ci 79 packages PASS; full/prod audits all severities 0; typecheck PASS; all 13 discovered test files/46 tests PASS with no skips; build PASS; Harness/all 52 actual fixture lines PASS; five actual local modes normalization/provider/migrations/http/browser PASS. Exact 001-007 live ledger and fixture cleanup zero; no production or new privilege/policy. 20-file scope/history/policy/001-006/no dependency change/empty index/diff guards PASS. Code checkpoint 8de0903a1045b9706cd857e0a6bbf0bd357deaee exact-head CI SUCCESS run 37636404811; complete Issue range 76 allowed files. Final metadata CI remains a separate required observation

## Human-approved implementation decisions (2026-10-07)

- Supabase Auth via @supabase/supabase-js and @supabase/ssr; cookie SSR, Next 16 proxy/session refresh, separate browser/server clients; trust verified server identity. Normal profile CRUD never uses service_role.
- Canonical migration source: supabase/migrations/*.sql. Existing notices/app_meta db:init stays unchanged; additive-first, no runtime DDL or destructive convenience rollback. Restore/forward-fix is the recovery direction.
- Stable AICHIVE account_id UUID separate from unique nullable auth_user_id; provider deletion never cascades to application/archive identity.
- Lifecycle, current member verification, future application state, operational restriction and capability axes are distinct and client-immutable. New member state unverified; no proof/application workflow.
- Nickname: required, trim/NFKC, 2-20 normalized Unicode code points; Unicode letters/numbers, underscore/hyphen only; reject whitespace/control/emoji/other symbols. Case-insensitive NFKC comparison key with DB UNIQUE and concurrent collision tests. MVP nickname-change cooldown NONE.
- Withdrawn retained public attribution reserves nickname; absent attribution may permit release after privacy cleanup. Model trusted future attribution/release eligibility and retryable cleanup with no invented retention or Q&A implementation.
- Exposed user tables initially use RLS/minimum grants; verified auth subject maps to account_id ownership. Withdrawal denies current app/DB access even with an old JWT and attempts provider sign-out/revocation; stable identity survives cleanup failure.
- Prefer isolated local Supabase/Docker. If unavailable, actual provider/RLS checks are BLOCKED; continue remaining implementation without production/notice_all fallback. Human later authorized project-pinned CLI/npx, actual Docker local integration and scoped tooling/bug fixes to resolve MAJOR-2. No system software installation or unrelated dependency upgrade.

## Implementation discoveries

- 2026-10-07: Main 02d7d38ad02bfb75ada6743d7c2152b4cbea609f is PR #8's confirmed squash commit; Issue #7 closed automatically. Reviewed dependency tree equals merged main. The old dependency branch is deleted locally/remotely; current installed/locked four targets agree and main production audit is 0.
- 2026-10-07: App Router exists in src/app. src/lib/db.ts wraps PGlite/postgres.js but its Driver/query/context is internal and exports notice operations, not a user-scoped transaction/RLS API. Never treat its existing connection as already least-privilege authenticated access.
- 2026-10-07: db/schema.sql contains notices/app_meta only; src/scraper/db-init.ts executes bootstrap SQL, not tracked migrations. No src/auth, src/platform, Supabase SDK/config/migrations, application session/proxy, RLS or validation library exists.
- 2026-10-07: .env.example contains PGlite and commented PostgreSQL/Supabase connection examples, not Auth configuration. No local Supabase variable names or process Supabase variables were found; values were not exposed. No live DB/provider/role/SMTP configuration is verified.
- 2026-10-07: src/app/go/knu-main/route.ts handles upstream WBBSSESSIONID only; it is unrelated to application identity and remains immutable.
- 2026-10-07: npm test explicitly lists tests/date-parsing.test.ts and tests/http-retry.test.ts; they use node:test/assert via tsx, including memory DB regression. New Auth tests will otherwise not run. The existing Harness quality workflow uses memory PGlite and cannot establish real provider/RLS/mail integration.
- 2026-10-07: docs/PROJECT_STATE.md is an older inspected snapshot, including a now-outdated unresolved dependency follow-up. This preparation does not change it or prior Task/Evidence metadata; current security truth is PR #8 plus this main audit.

- 2026-10-07 MAJOR-2 continuation: Docker Engine 29.8.2/desktop-linux permits the dedicated stack. CLI 2.120.0 is an exact devDependency; existing non-root lock entries are unchanged. Container PostgreSQL 17.11 supplies backup tools. Port 3100 avoids the observed Windows 3000 reservation; isolated OTP expiry 60s enables an actual elapsed provider-email denial without changing the app's 15-minute recovery policy. The live runbook owns reproducible commands; Evidence owns failures/fixes/observations.

Use the [workflow](../../docs/development/WORKFLOW.md). This Task owns accepted scope and continuation, the plan owns approach, and Evidence owns observed checks.
