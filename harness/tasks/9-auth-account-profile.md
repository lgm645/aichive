# Task #9: Auth / Account / Profile foundation

## Contract

- Issue: https://github.com/lgm645/aichive/issues/9
- Product requirement/decision: [canonical SPEC](../../docs/product/SPEC.md) D02/D03/D04/D05/D06/D07/D17 and later human-approved Issue #9 implementation/nickname decisions below. SPEC remains unchanged.
- Outcome: Email/password ownership-confirmed identity, session/recovery, required nickname/profile, withdrawal and server/RLS private-data boundaries. Continuous M1-M6 implementation is now authorized after the three-document preparation checkpoint.
- Base commit: 02d7d38ad02bfb75ada6743d7c2152b4cbea609f
- Dependencies: PR #8 MERGED/Issue #7 CLOSED and main production audit total 0. Architecture/nickname choices are HUMAN_APPROVED. Local isolated Supabase is preferred; absent stack blocks only actual integration checks.
- Allowed modification areas: FIRST CHECKPOINT: exactly this Task, matching Evidence, ExecPlan. AFTERWARDS: src/auth/**, necessary src/platform/**, scoped src/app/(auth)/**, account/**, auth/**, api/account/**, src/proxy.ts and minimal root composition; supabase/config.toml, supabase/migrations/*.sql and isolated SQL/tests; tests/auth/** and scripts/test.mjs discovery; minimal package.json discovery/explicit opt-in local integration script/approved @supabase/supabase-js and @supabase/ssr plus lockfile; placeholder .env.example; approved Auth ADR and minimum architecture/database/security docs. No parallel migration history.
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

Detailed paths, sequencing, rollback and check applicability live in the ExecPlan. M1-M6 implementation is a review candidate with ordinary/model verification; actual integration and independent/human acceptance remain outstanding.

## Team handoff rules

- Intended continuation: initiating executor -> teammate executor -> initiating executor, on this same feature branch. One active writer at a time; transfer ownership explicitly in the Issue/PR before another executor edits. Do not encode device identity in records.
- No force push, no amend/rebase of pushed commits. Do not silently reset/rewrite the shared branch; coordinate main integration without rewriting published history.
- Before an authorized handoff: update checkpoint/evidence, validate scope, create a scoped commit, push, then compare full local/tracking/actual remote SHAs and clean state. A record cannot contain its own future commit SHA.
- Receiving executor reads Issue, this contract, plan and canonical rules; fetches/checks out the branch, compares the actual remote checkpoint and inspects worktree/index before editing; provisions only its isolated safe environment and re-runs applicable checks.
- First confirm the authorized three-document remote checkpoint; then push/confirm each natural milestone. Actual remote branch head is authoritative.
- Current remote checkpoint fields describe confirmations known before writing. Do not replace historical evidence or claim application acceptance from file existence/harness PASS.

## Checkpoint

- State: ready-for-review
- Branch: feat/9-auth-account-profile
- Last remote checkpoint SHA: 9063ed6fa5157883967cc7a38eb9a0186088be3a (confirmed complete implementation checkpoint; this follow-up changes only Task/Evidence metadata, actual current ref is authoritative)
- Last verified commit SHA: 9063ed6fa5157883967cc7a38eb9a0186088be3a (final-head GitHub Harness quality SUCCESS, run 37517165750; all source/SQL/package behavior unchanged by this record-only follow-up)
- Last completed milestone: M6 implementation-complete candidate with ordinary verification PASS and actual isolated provider/RLS verification explicitly BLOCKED
- Next exact action: fresh-context independent review of Issue #9
- Blockers: Actual Supabase/Auth/mail/PostgREST/non-owner PostgreSQL/browser and real CLI apply/retry/restore BLOCKED by absent Docker/podman/WSL/local stack. Continue with independent review; live acceptance remains required before merge/release. No remote credentials currently required/requested
- Checks still required: Fresh-context independent review and subsequent human review; actual isolated provider/mail/browser/RLS/concurrent PostgreSQL/CLI migration verification; CI must run on any later final PR head. No PR/merge/deployment authorized
- Implementation status: IMPLEMENTATION_COMPLETE_CANDIDATE; not acceptance-complete/merge-ready/released; execution stops after confirmed checkpoint
- Handoff status: Implementation checkpoint REMOTE_CONFIRMED and final-head CI PASS; record-only follow-up; no executor handoff requested

- Completed milestones: P0 and M1-M5 implementation; M6 ordinary verification/review candidate. Actual integration remains BLOCKED, not PASS
- Current/in-progress milestone: none; independent review is next
- Completed portions of current milestone: No partially written implementation; live acceptance checks remain BLOCKED
- Checks completed: npm ci PASS; full/prod audits 0; 39 tests/11 files; type/build PASS; 52 fixtures; loopback HTTP/private-cache/safe-redirect/scope/immutability checks PASS. GitHub quality CI SUCCESS at 9063ed6fa5157883967cc7a38eb9a0186088be3a. Local/tracking/actual remote equality 0/0 CLEAN confirmed; final metadata follow-up only two records

## Human-approved implementation decisions (2026-10-07)

- Supabase Auth via @supabase/supabase-js and @supabase/ssr; cookie SSR, Next 16 proxy/session refresh, separate browser/server clients; trust verified server identity. Normal profile CRUD never uses service_role.
- Canonical migration source: supabase/migrations/*.sql. Existing notices/app_meta db:init stays unchanged; additive-first, no runtime DDL or destructive convenience rollback. Restore/forward-fix is the recovery direction.
- Stable AICHIVE account_id UUID separate from unique nullable auth_user_id; provider deletion never cascades to application/archive identity.
- Lifecycle, current member verification, future application state, operational restriction and capability axes are distinct and client-immutable. New member state unverified; no proof/application workflow.
- Nickname: required, trim/NFKC, 2-20 normalized Unicode code points; Unicode letters/numbers, underscore/hyphen only; reject whitespace/control/emoji/other symbols. Case-insensitive NFKC comparison key with DB UNIQUE and concurrent collision tests. MVP nickname-change cooldown NONE.
- Withdrawn retained public attribution reserves nickname; absent attribution may permit release after privacy cleanup. Model trusted future attribution/release eligibility and retryable cleanup with no invented retention or Q&A implementation.
- Exposed user tables initially use RLS/minimum grants; verified auth subject maps to account_id ownership. Withdrawal denies current app/DB access even with an old JWT and attempts provider sign-out/revocation; stable identity survives cleanup failure.
- Prefer isolated local Supabase/Docker. If unavailable, actual provider/RLS checks are BLOCKED; continue remaining implementation without production/notice_all fallback.

## Implementation discoveries

- 2026-10-07: Main 02d7d38ad02bfb75ada6743d7c2152b4cbea609f is PR #8's confirmed squash commit; Issue #7 closed automatically. Reviewed dependency tree equals merged main. The old dependency branch is deleted locally/remotely; current installed/locked four targets agree and main production audit is 0.
- 2026-10-07: App Router exists in src/app. src/lib/db.ts wraps PGlite/postgres.js but its Driver/query/context is internal and exports notice operations, not a user-scoped transaction/RLS API. Never treat its existing connection as already least-privilege authenticated access.
- 2026-10-07: db/schema.sql contains notices/app_meta only; src/scraper/db-init.ts executes bootstrap SQL, not tracked migrations. No src/auth, src/platform, Supabase SDK/config/migrations, application session/proxy, RLS or validation library exists.
- 2026-10-07: .env.example contains PGlite and commented PostgreSQL/Supabase connection examples, not Auth configuration. No local Supabase variable names or process Supabase variables were found; values were not exposed. No live DB/provider/role/SMTP configuration is verified.
- 2026-10-07: src/app/go/knu-main/route.ts handles upstream WBBSSESSIONID only; it is unrelated to application identity and remains immutable.
- 2026-10-07: npm test explicitly lists tests/date-parsing.test.ts and tests/http-retry.test.ts; they use node:test/assert via tsx, including memory DB regression. New Auth tests will otherwise not run. The existing Harness quality workflow uses memory PGlite and cannot establish real provider/RLS/mail integration.
- 2026-10-07: docs/PROJECT_STATE.md is an older inspected snapshot, including a now-outdated unresolved dependency follow-up. This preparation does not change it or prior Task/Evidence metadata; current security truth is PR #8 plus this main audit.

Use the [workflow](../../docs/development/WORKFLOW.md). This Task owns accepted scope and continuation, the plan owns approach, and Evidence owns observed checks.
