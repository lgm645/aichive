# Evidence for Task #62 — isolated write QA target preflight

## Initial implementation (2026-10-27 KST)

- Branch: `chore/62-write-qa-target-preflight`
- Base: `e7dd35e7d27ac48aba2e0c273eeee2e8aa66ec44` (AICHIVE main after PR #59).
- Change: Pure TypeScript validation, non-networking CLI, negative-first deterministic tests, `npm run qa:preflight` and staging write-plan instructions.
- Status: **CODE VERIFIED on 85aa7ca724ca53bcc886aa8858eb8a48111d2f67**; later evidence-only commit requires final CI.

## Checks

| Check | Result |
| --- | --- |
| Source inspection: only allowed files, no SQL/credentials/collector/app-route modifications | PASS: seven scoped files in PR #63; no SQL/credentials/collector/app-route files |
| Pure input validation (production host/project/mismatch/missing scope) | PASS: GitHub Actions #40449277027 on 85aa7ca724ca53bcc886aa8858eb8a48111d2f67 |
| CLI emits fixed errors without sensitive values | PASS: GitHub Actions #40449277027 on 85aa7ca724ca53bcc886aa8858eb8a48111d2f67 |
| Safe harness, typecheck, full tests and build | PASS: CI #40449277027 on code head 85aa7ca724ca53bcc886aa8858eb8a48111d2f67; final receipt head 38ecaf3a3e3d391972d92c7c3e2c93f6043b193c also PASS in CI #40449760735 |
| Real staging writes / real user creation / live scraping | **NOT_RUN by design** |
| Actual approval-ref ownership and target/deployed SHA verification | **NOT_RUN** (requires operator approval and separate read-only environment checks) |

## Failure and correction

- First CI run #40449107089 **FAIL** at typecheck: narrow spawned-process environment fixture omitted required `NODE_ENV` type.
- Added `NODE_ENV: "test"` in the test-only subprocess environment; second CI #40449277027 **PASS** for harness, typecheck, full tests and build. No runtime security behavior or target allowlist changed.

## Resumed review and regression repair (2026-10-27T16:25:00+09:00)

- Subject: `38ecaf3a3e3d391972d92c7c3e2c93f6043b193c` plus the explicitly uncommitted canonical-origin check, normalization regressions and CLI success fixture.
- Environment: Windows; Node 24.11.1 / npm 11.6.2; PGlite `memory://`; `DATABASE_URL` removed; telemetry disabled; no local credential file.
- Install: first sandboxed `npm ci --no-audit --no-fund` **FAIL**, exit 1, npm reported `Exit handler never called`; identical pinned install with registry access **PASS**, exit 0. Lockfile/dependency versions unchanged.
- Review **FAIL** on the original head (AC-3): `new URL()` removed dot paths before validation, so `https://aichive-staging.example.org/.` passed despite the path prohibition. The same parser is used for the Supabase URL. Empty delimiters, userinfo, backslashes and control characters also require checking before accepting a normalized origin.
- Red reproduction: `node --import tsx --test tests/app/write-qa-target.test.ts` with only new regressions **FAIL**, exit 1: 9 passed / 1 failed (`Missing expected exception`).
- Repair: require raw input to equal its canonical origin, optionally with one root slash. Keep the independent production denylist and fixed errors. No network, DB, Auth, collector or authorization behavior added.
- Green focused check: same command **PASS**, exit 0: 10 tests, including both URL fields and fixed-output success/failure subprocess cases (AC-1 through AC-4).
- Full safe verification: running with `TEST_CONCURRENCY=2`; harness (29 contracts / 52 dependency fixtures) and typecheck **PASS**; full tests/build are **NOT_RUN to completion** at this checkpoint. A later receipt must record their actual outcome.
- Full PR range review: seven allowed files; package change is one script only; lockfile, dependencies, routes, schema, credentials, workflows and deferred #32/#35 unchanged. The synthetic approval URL is a fixture, never evidence of actual owner approval.

## Repair checkpoint verification (2026-10-27T16:30:00+09:00)

- Subject: `5877553a8ea27d515b93135365cb13c5fae14944`, pushed and independently confirmed with `git ls-remote`; the earlier uncommitted tested code was committed without source changes.
- `npm run verify` with the safe settings above and `TEST_CONCURRENCY=2`: harness **PASS** (29 contracts / 52 fixtures), typecheck **PASS**, full tests **PASS** (268/268; 64 files; zero skips). Combined command exit 1 at build only: Windows sandbox denied Turbopack's junction creation (OS error 5).
- Identical safe-environment `npm run build` outside that filesystem restriction: **PASS**, exit 0, compiled, typechecked and generated all 16 static pages. No code/configuration change, service startup, scraping or live DB was needed for the retry.
- `git diff --check`: **PASS**, exit 0. Final seven-file diff remains within the contract. Dependencies and lockfile unchanged.
- [Review and resolved finding](https://github.com/lgm645/aichive/pull/63#pullrequestreview-5663553628): full range reviewed, AC-3 defect reproduced and repaired; no additional blocking code finding. Human merge approval remains separate.
- [Repair-head CI #40467328967](https://github.com/lgm645/aichive/actions/runs/40467328967): running when this receipt was written; final evidence-only head needs its own required CI. The current PR check result is authoritative; this record does not predict it.
- Live signup/login writes, account/fixture provisioning, subscriptions and Q&A mutations: **NOT_RUN**. Existing staging approval and isolation gates remain in force.
- Receipt-only harness check initially **FAIL** because checkpoint state `review` is not in the accepted enum; corrected to `ready-for-review` before the receipt commit. No code changed.

## Known production project inventory follow-up — 2026-10-27 KST

- Previous receipt head `8f086fac35df371b2215406ebe19f04cfa456a18`: [CI #40467924038](https://github.com/lgm645/aichive/actions/runs/40467924038) **PASS** for install, harness, typecheck, all tests and build.
- A read-only Supabase project inventory returned only `aichive-demo` and the existing `notice_all`. It exposed no credential and performed no SQL. There is no separately provisioned hosted staging project in that inventory.
- Review found a second production-isolation gap: the denylist had the AICHIVE ref only. The known `notice_all` project ref could be paired with a declared staging app and pass. AC-2 was clarified before the repair to cover both known production databases, in accordance with the existing repository isolation invariant; allowed files and offline-only scope are unchanged.
- Subject: `8f086fac35df371b2215406ebe19f04cfa456a18` plus the two-project denylist, its regression and corresponding task/plan text. Red test **FAIL**, exit 1, 9/10 passed (`Missing expected exception`); green after adding the known ref **PASS**, exit 0, 10/10 passed. Safe harness **PASS** (29 contracts / 52 fixtures) and typecheck **PASS**.
- The new check is entirely offline. No production connection, account mutation, new project, migration, service key, real approval lookup or write runner was used. Supabase project IDs are non-secret denylist identifiers; their keys were not retrieved.
- Final-head full CI remains required for this follow-up. Previous 268-test/build PASS is historical evidence, not a claimed rerun on the follow-up. Keep Draft until its exact-head CI succeeds.

## Boundary

Passing this guard proves **input consistency only**. No staging credentials, identities, approvals, database mutation, app deployment, operations or user data are authorized, accessed or inferred. Issue #32 / PR #35 hold and `notice_all` isolation unchanged.
