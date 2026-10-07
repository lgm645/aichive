# ExecPlan #9: Auth / Account / Profile foundation

## Purpose and authority

Implement the approved Auth / Account / Profile vertical slice on branch feat/9-auth-account-profile after its three-document preparation checkpoint. The [Task Contract](../../harness/tasks/9-auth-account-profile.md) owns acceptance criteria, allowed/forbidden areas and current checkpoint; [Evidence](../../harness/evidence/9-auth-account-profile.md) owns actual observations. [Issue #9](https://github.com/lgm645/aichive/issues/9) owns the queue and approval discussion.

Canonical [SPEC](../product/SPEC.md) D02/D03/D04/D05/D06/D07/D17 and the [architecture](../architecture/OVERVIEW.md), [database](../database/RULES.md), [security](../security/RULES.md), [workflow](../development/WORKFLOW.md) and [plan rules](../../.agent/PLANS.md) govern this work. No product-policy text is changed. Human approves implementation and the decisions below. First checkpoint only the three records; afterwards continue M1-M6 through candidate unless a real stop condition occurs.

## Verified starting facts and file/interface map

Base main is 02d7d38ad02bfb75ada6743d7c2152b4cbea609f, the confirmed dependency squash merge. There are no Auth feature commits. Main versions are next 16.3.6/sharp 0.35.5/undici 7.29.1/source-map-js 1.2.2 and fresh production audit is 0.

| Actual path | Observed responsibility / consequence |
| --- | --- |
| src/app/page.tsx, layout.tsx | Existing server-rendered public notice feed/composition; preserve its behavior and current URLs |
| src/app/api/refresh/route.ts | Public write-capable refresh, GET may create metadata; avoid calling POST or using it as Auth bootstrap |
| src/app/feed.xml/route.ts, go/knu-main/route.ts | Existing RSS/upstream session redirect; not Auth/session foundation |
| src/lib/loadFeed.ts, queries.ts | Notice reads/global cache; never cache private Auth/profile output here |
| src/lib/db.ts | Internal PGlite/postgres.js driver and notice operations; no public user-scoped transaction/role contract |
| db/schema.sql, src/scraper/db-init.ts | Idempotent notices/app_meta bootstrap; no migration history, Auth tables or RLS |
| package.json | No Supabase/Auth/validation SDK; node:test via tsx with two explicit test paths; commands check:harness/typecheck/test/build/verify |
| .node-version, .env.example | Node 24.11.1; safe PGlite settings and commented DB URL examples; no Auth config/confirmed credentials |
| .github/workflows/ci.yml | Linux memory-only V0-V2 quality checks; no real Auth, mail, database service or production secret |
| docs/decisions/0001-project-harness.md | Harness decision only, not approval of an Auth provider/schema/RLS model |

No src/auth, src/platform, src/proxy.ts, src/middleware.ts, db/migrations or supabase configuration is present. No validation library or application login/session code was found. SQL inspection cannot establish live role grants/RLS. The older PROJECT_STATE snapshot is orientation; PR #8/main audit establish current dependency resolution. Do not edit PROJECT_STATE or prior records during this preparation.

## Approach, alternatives and prerequisites

### Approved provider and module direction

Approved: Supabase Auth via @supabase/supabase-js and @supabase/ssr, cookie SSR with Next 16 proxy/session refresh and separate browser/server clients; PostgreSQL least-privilege/RLS. Write the accepted ADR during M1. No self-managed passwords or general service-role user CRUD.

Provider-managed password/email handling avoids creating a bespoke password/token store in this slice. Changing the selected provider needs approval/ADR revision. Existing postgres.js access may remain for notices; it must not silently become an RLS-bypassing user CRUD channel.

Server composition -> auth public services -> platform provider/data adapters. Platform does not import Auth feature internals or Next routes. Prefer routes/actions owning HTTP/form validation and services owning policy/lifecycle decisions. Client UI invokes scoped server operations; only a necessary provider Auth browser adapter may use publishable config, never DB credentials/server adapters. Existing tsconfig has no @/ path alias; use actual relative paths or obtain a reviewed config change.

### Approved identity/state foundation; concrete SQL is M1 work

| Logical record | Intended minimum responsibility |
| --- | --- |
| Private account/identity link | Stable application account ID and provider subject; current active/withdrawn lifecycle; minimal timestamps for idempotent withdrawal/cleanup. Email/password remain provider-owned rather than copied into public profile |
| Private current member verification | Unverified/verified/revoked semantics and only necessary verified cohort metadata; defaults cannot become verified through email confirmation or client input. No application/proof table or processing in this slice |
| Private operational restriction | Separate from verification and withdrawal; do not create admin/restriction UI or new restriction policy |
| Owner profile / safe identity projection | Required nickname, minimal onboarding/change metadata; only trusted cohort if later provided by approved verification. No real name/full student number/proof collection or public email |
| Nickname claim/reservation | Unique approved canonical nickname key, display value, active/reserved ownership and necessary attribution link. Atomic claim/change transaction; no client-controlled reservation/release |
| Withdrawal cleanup progress | Only necessary retry state for provider revocation/private cleanup/reservation release. No blanket 90-day email/profile retention rule or raw proof storage |

Use a stable application identity independent of removable provider credentials. Any provider FK/delete behavior must avoid cascades into retained identity/attribution. Do not create Q&A/content tables; expose a narrow future retained-attribution contract and test its two outcomes with synthetic fixtures. The actual current repository has no Q&A attribution. Treat unavailable future attribution/cleanup confirmation as a retryable condition, not proof of zero attribution or permission to release a nickname.

Normal self profile access must use a verified user's DB identity/RLS (candidate Supabase Data API with user JWT); no generic service-role client for it. Protected account/verification/restriction changes need narrow audited server procedures/column grants, not an own-row policy that makes privileged columns writable. Private state must not be placed into a broadly readable profile table.

### RLS and session design requirements

- Initially grant only the operations needed. Enable RLS and minimal grants together before exposing user-owned data. Owner predicates alone do not protect privileged columns; split tables and/or narrowly scoped procedures/column grants.
- Guest and other users cannot read private account/email/state or update an owner's record. Owner access requires verified subject plus a current usable lifecycle. No verified-member requirement is invented for ordinary profile management.
- Server verifies provider identity; never authorize from an unvalidated cookie/session object or editable user metadata. On the proposed Supabase route, getClaims verifies identity, with fresh getUser where current provider/email state is necessary; current app lifecycle comes from authoritative DB state.
- Withdrawal denial must hold even for a previously issued valid JWT. Provider refresh-token revocation alone is insufficient; both server and RLS consult current lifecycle. Avoid pooled global role/claim state leaking between users.
- Any helper/procedure with SECURITY DEFINER needs a fixed safe search_path, minimal grants/ownership, validated caller and constrained result. Any public projection/view must preserve underlying security and omit private columns; no new user directory endpoint.
- Never serve/cache refreshed Set-Cookie or private profile output across users. Preserve provider cookie response headers, validate callbacks and allowlist local intended redirects. Explicitly design CSRF/origin checks, safe errors, rate limiting and token handling; never log passwords/tokens/email recovery URLs.
- Provider administration for revocation/cleanup is server-only and narrowly scoped. No blanket admin privilege, member verification or raw-proof access is created.

These are approved constraints, not yet implemented RLS. [Supabase SSR guidance](https://supabase.com/docs/guides/auth/server-side/nextjs) documents cookie clients, verified claims and per-user caching risks; [RLS guidance](https://supabase.com/docs/guides/database/postgres/row-level-security) documents grants plus policies and untrusted user metadata. The [email/password guide](https://supabase.com/docs/guides/auth/passwords) covers signup/reset and local Mailpit verification. Pin/review compatible SDK versions during M1; no unrelated upgrades.

### Migration design and safe transition

Canonical source: supabase/migrations/*.sql with Supabase versioned migration tracking. No parallel db/migrations ledger or second bespoke history. Existing db:init remains notice bootstrap. Additive-first, no runtime DDL; restore/forward-fix instead of unsafe destructive down SQL.

Define forward apply, retry behavior after interruption, checksum mismatch refusal, old/new application compatibility, row/index/role grant invariants and recovery before creating SQL. Preserve existing notices/app_meta and their IDs/first_seen_at. Use a privileged isolated migration role only for DDL, separate from ordinary non-owner runtime/RLS test roles. No request-time Auth DDL.

Prefer rollback by disabling the new feature entry points while retaining data for recovery. Destructive down migrations require an explicit isolated backup/restore plan and review; never drop populated account/attribution or notice data automatically. Verify fresh install, upgrade from the actual two-table baseline, repeat apply, interrupted apply/retry and recovery on isolated data.

## Ordered milestones and expected files

After the three-document checkpoint, implementation paths below are authorized within the contract; expansion still requires approval.

| Milestone | Expected paths / operations | Observable exit and verification |
| --- | --- | --- |
| M1 DB/Auth foundation | Approved docs/decisions/<next>-auth-foundation.md; src/auth/public.ts and server service contracts; src/platform/auth/provider.ts and selected Supabase server adapter; src/platform/db/auth-data.ts if needed; supabase/migrations/<timestamp>_auth_account_profile.sql and Supabase migration tracking; tests/auth/foundation.test.ts, migration.test.ts; minimal approved SDK/package/placeholder env changes | Architecture/role/schema/migration decisions approved; additive apply/retry/recovery and initial grant/RLS denial tests pass; no secrets/notice regression |
| M2 Signup/login/session/password reset | src/app/(auth)/signup/page.tsx, login/page.tsx, forgot-password/page.tsx; src/app/auth/confirm/route.ts; src/app/account/reset-password/page.tsx; narrow server actions/Route Handlers; src/proxy.ts if approved cookie refresh requires it; src/auth/server.ts/session.ts/validation.ts; tests/auth/session.test.ts and recovery.test.ts | Signup/email confirm/non-school email/login/logout/reset work on isolated provider/mail; unverified member remains unverified; expired/replayed/forged callbacks and cross-user cache/session cases rejected |
| M3 Profile/nickname | src/app/account/profile/page.tsx, necessary src/app/api/account/profile/route.ts or actions; src/auth/profile.ts, nickname.ts, public-identity.ts; only reviewed additive nickname migration if needed; tests/auth/profile.test.ts and nickname.test.ts | Approved nickname details applied server-side and atomically; concurrent unique/reserved collision tests pass; private/public projection separation; ordinary unverified owner allowed |
| M4 Account lifecycle | src/app/account/withdraw/page.tsx and a scoped withdrawal operation; src/auth/withdrawal.ts and retained-attribution interface; minimal platform lifecycle-admin adapter; cleanup retry logic; tests/auth/withdrawal.test.ts | Own withdrawal only; all stale-session app/DB operations denied; retry-safe provider cleanup; retained-attribution reservation and no-attribution release distinguished without Q&A implementation |
| M5 RLS/authz/security tests | tests/auth/authorization.test.ts, tests/auth/integration/** and isolated SQL/role fixtures; scoped grant/policy corrections within approved model | Guest/other-owner/withdrawn/mass-assignment/forged identity tests run with actual non-owner DB roles; provider and application state separation; minimum privilege verified |
| M6 Verification/handoff | Task/Evidence/plan; minimal approved test discovery/scripts; PROJECT_STATE only later in an authorized merge-ready feature change | Ordinary full suite + isolated provider/mail/RLS evidence, final-head CI, scoped remote checkpoint and reviews; clean confirmed handoff; deployment excluded |

M1 includes RLS/grants and their negative tests, so exposing new tables is never postponed until M5. Actual provider checks require an isolated target; its absence blocks those checks only. M3 follows the exact nickname rules below. M4 cannot release a reservation before both cleanup and attribution conditions are established. M6 cannot mark this feature complete from mocked tests alone.

## Validation and verification plan

Ordinary checks: Node 24.11.1 / npm 11.6.2, npm ci; DB_DRIVER=pglite, PGLITE_DATA=memory://, DATABASE_URL unset/empty, NEXT_TELEMETRY_DISABLED=1. Run npm run check:harness; npm run check:harness -- --fixtures; npm run typecheck; npm test; npm run build; git diff --check. New test files must enter npm test discovery; it currently runs only two named files. Keep the existing seven notice regressions.

| Level / test group | Required cases / truthful evidence boundary |
| --- | --- |
| V0 every checkpoint | Contract/link/scope, 52 actual fixture lines, no suspicious tracked files, no client/server or feature/platform boundary violations; inspect semantic dependency diff if approved SDK additions occur |
| V1 unit/service | Validation, safe public DTOs, provider error normalization, identity/state separation, nickname canonicalization/atomic collisions, ownership, lifecycle retry and withdrawal; mocked provider and memory DB only |
| V2 existing regression/build | Typecheck, all discovered tests and production build in safe memory environment; import/build must not contact live Auth/DB or require production secrets |
| Isolated migration/DB integration | Apply/retry/recovery over copied synthetic two-table baseline; actual non-owner roles and per-user JWT/claims; SELECT/INSERT/UPDATE/DELETE and protected-column/procedure checks; notice IDs/data invariant checks |
| Isolated provider/email/browser integration | Local Supabase + Mailpit or an explicitly approved AICHIVE development Auth/mail target; signup/confirm, login/logout, session refresh, reset/replay/expiry, nickname onboarding, withdrawal/stale-token denial, private fields and no shared session cache |
| CI/review | Existing Linux Harness quality remains memory-only. Extend discovery first; choose explicit opt-in isolated integration commands (candidate npm run test:auth:integration / test:auth:rls) in approved implementation. Do not imply those scripts exist now or that ordinary CI verifies real RLS |

Negative access matrix must cover guest, user A, user B, withdrawn A with old JWT, member-unverified owner, verified actor with no ownership, and client-supplied privileged/cohort/owner fields. Test lack of grants as well as RLS denial and column/procedure restrictions. Do not run denial tests under a table owner/service_role and call them proof of RLS.

Actual external provider/migration checks are BLOCKED until a target is isolated and approved; they cannot use the ordinary memory-env DATABASE_URL guard. Confirm target without printing endpoints/secrets, use synthetic accounts and local mail, then record exact target class/command and result. No real scraping, refresh POST, collection workflow, notice_all DB or deployment.

## Decisions, credentials and implementation gates

- Approved nickname: required; trim/NFKC; normalized 2-20 Unicode code points; Unicode letters/numbers plus underscore/hyphen only. Case-insensitive NFKC key with DB UNIQUE and concurrent collision tests. MVP cooldown NONE; no invented retention/reservation expansion.
- Human approves Supabase Auth/SSR, stable account_id and unique nullable auth linkage without archive cascade, independent states, initial RLS/minimum grants and Supabase canonical migrations. Write the approved ADR in M1; no approval blocker remains.
- D02 leaves token lifetime/provider session design technical. Choose secure mechanism and invalidation within the accepted ADR without redefining the product access matrix.
- Agree privacy cleanup implementation/timing within D02/D03/D05/D07. Do not extend collection/retention or conflate proof audit with all private data.
- No credentials needed for current planning, mocks or ordinary memory checks. Later real Auth integration needs isolated Supabase URL/publishable key, test email/redirect configuration and test identities. Narrow provider administration/DDL may require a server-only admin secret/isolated migration connection. Prefer local generated test credentials; never request secrets in chat, write real values to .env.example or copy notice_all production credentials.
- First checkpoint includes only Task/Evidence/ExecPlan. Afterwards scoped code/SQL/RLS/tests, two approved SDKs and milestone commits/pushes are authorized continuously. No PR/deployment. Local stack absence blocks only actual integration verification; never use production as fallback.

## Risks, retries, rollback and handoff

- Interrupted signup/profile creation: provider identity and app setup must be idempotently reconciled after verified identity; do not auto-promote membership or trust arbitrary signup metadata.
- Nickname races: canonical unique index plus transaction; approved policy determines canonicalization. Release old/new claims consistently; DB conflict becomes a safe user-facing error.
- JWT/DB state divergence: current lifecycle and trusted verification are authoritative; cached provider claims cannot restore a withdrawn account's access.
- Provider cleanup failures: first deny app/DB activity, persist only minimal retry information, revoke/cleanup through narrow adapter and prove completion before nickname release. Do not declare cleanup PASS from intent.
- Connection/role leakage or privileged bypass: preserve notice connection behavior; separate authenticated data path and non-owner tests; fixed-role connection or transaction-scoped claims only if explicitly approved.
- Schema rollback: additive first, no destructive auto-reversal; disable entry points and use reviewed isolated restore/forward fix. Never overwrite main or shared pushed history.
- Exact dependency versions/security gate must be rechecked if adding approved SDKs later; no opportunistic package upgrades.
- One active executor; explicit transfer in Issue/PR; no force push/amend/rebase of pushed commits. Outgoing writer updates Task/Evidence, commits/pushes only when authorized, confirms full remote SHA and clean state; incoming writer fetches/compares and verifies before edits. First confirm the three-document recovery checkpoint; then push/confirm natural milestone checkpoints.

## Plan changes and continuation

- 2026-10-07: Initial plan uses actual merged main and repository preflight. Supabase remains a proposal because only DB examples/comments mention it; no provider or RLS approval/infrastructure was found.
- 2026-10-07: Security checks begin with the schema foundation; the M5 milestone completes the access matrix rather than postponing protection.
- 2026-10-07: No implementation milestone has started. Preparation-only authorization explicitly forbids feature commits, so the three records remain uncommitted and no feature remote branch/checkpoint is claimed.

Next exact action: implement Milestone 1 of the approved Auth / Account / Profile vertical slice

## Human-approved implementation decisions (2026-10-07)

- Supabase Auth via @supabase/supabase-js and @supabase/ssr; cookie SSR, Next 16 proxy/session refresh, separate browser/server clients; trust verified server identity. Normal profile CRUD never uses service_role.
- Canonical migration source: supabase/migrations/*.sql. Existing notices/app_meta db:init stays unchanged; additive-first, no runtime DDL or destructive convenience rollback. Restore/forward-fix is the recovery direction.
- Stable AICHIVE account_id UUID separate from unique nullable auth_user_id; provider deletion never cascades to application/archive identity.
- Lifecycle, current member verification, future application state, operational restriction and capability axes are distinct and client-immutable. New member state unverified; no proof/application workflow.
- Nickname: required, trim/NFKC, 2-20 normalized Unicode code points; Unicode letters/numbers, underscore/hyphen only; reject whitespace/control/emoji/other symbols. Case-insensitive NFKC comparison key with DB UNIQUE and concurrent collision tests. MVP nickname-change cooldown NONE.
- Withdrawn retained public attribution reserves nickname; absent attribution may permit release after privacy cleanup. Model trusted future attribution/release eligibility and retryable cleanup with no invented retention or Q&A implementation.
- Exposed user tables initially use RLS/minimum grants; verified auth subject maps to account_id ownership. Withdrawal denies current app/DB access even with an old JWT and attempts provider sign-out/revocation; stable identity survives cleanup failure.
- Prefer isolated local Supabase/Docker. If unavailable, actual provider/RLS checks are BLOCKED; continue remaining implementation without production/notice_all fallback.

- 2026-10-07: Later approval supersedes preceding historical proposal/stop; continue M1-M6. Docker/Supabase CLI were not found on PATH; actual integration may be BLOCKED while remaining implementation continues.

## Implemented approach updates

- M1: Fixed Unicode 16 L/N validation in SQL agrees with pinned Node normalization; private account state is separated from owner-only public.account_profiles. SDK additions preserve all previous non-root lock entries. Memory PGlite synthetic roles provide model checks only; no installed Docker/WSL stack permits actual Supabase integration here.
- M2: Plain server-rendered forms use same-origin POST /auth/actions and safe 303 redirects; no user IDs or provider error text are accepted/exposed. PKCE email callback uses fresh getUser plus current lifecycle; optional sb_flow_id is validated and passed to the pinned SDK. Password recovery issues a random HTTP-only nonce with only its hash retained in an owner-bound 15-minute single-use DB grant. Consumption precedes provider update; uncertain failures require a fresh email. Provider email confirmations/rate limits and redirect allowlist must be enabled in the isolated target before acceptance. No new product eligibility or retention rule.

- M4: Self-withdrawal records lifecycle/job before best-effort global/local signout and clears this project's auth cookies. A server-only provider-delete/finish adapter is injectable into a retry coordinator, with no public route or automatic worker. Unknown attribution keeps a pending reservation; future trusted archive integration must establish none/retained. Withdrawal removes short-lived recovery hashes; full proof/private-data cleanup is outside this slice.

- M5: A bounded UTF-8 form reader enforces exact fields/duplicate rejection before service calls. Cookie refresh retains prior SDK cache headers/chunks. Forward guards recheck email confirmation at DB boundaries and share Unicode trimming. Default full Unicode 16 case-folding replaces locale-dependent lowercase keys; collisions abort atomically without user deletion/rename. Test-only file checksums pin reviewed migrations, not a second runtime ledger. Actual local integration has a loopback-only opt-in runner; missing stack blocks it before connection.

- M6: A static account entry in root composition exposes the new routes without reading/caching personal sessions in notices. Full ordinary verification and credential-free loopback runtime complete the review candidate; actual isolated provider/CLI/browser evidence remains BLOCKED. Review disposition is in Task/Evidence. Stop after final confirmed remote checkpoint; no PR/merge/deployment.

- MAJOR-2 live validation: Human-provisioned Docker now permits the dedicated local stack. Pin CLI 2.120.0, run only the five required services, read generated credentials into guarded child-process memory, and use container PostgreSQL client tools. Use port 3100 because Windows reserves 3000; run a production build for private-cache/SSR/proxy checks. Installed Edge/Chromium uses an isolated disposable profile and real DOM/email flows; provider expiry is observed under the isolated 60-second setting while the app's 15-minute recovery policy stays unchanged. Test worker count can be bounded for Docker/PGlite memory contention. Live commands/prerequisites are in the Supabase runbook; observations and finding disposition belong to Evidence/Task.

- New normalization MAJOR (review 51e50): reproduce outlined-digit duplicate using two actual ordinary JWTs before changing schema. Choose Option B: complete version-pinned Unicode 16 UCD + UAX15 algorithm in app/DB, preserving user-scoped RPC and avoiding a new privileged profile boundary. Reject example-only patches. Add immutable forward 007 with locked collision detection/rollback; preserve 001-006. Run full official conformance and all accepted generated compatibility/composition cases against actual DB key/RPC semantics; direct JWT, independent concurrency, reserved claims and previous-name preservation; actual CLI collision failure/apply/repeat and affected critical provider/HTTP/browser regression. Existing cleanup/notice tests are retained; migration runner only extends ordered later-version application. Then ordinary regression/audits, scoped push, exact code/final metadata CI and fresh-context final re-review.
