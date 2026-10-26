# Evidence #48: single-source collection preparation

- recorded_at: 2026-10-26T20:51:03+09:00
- subject_commit: ee6dc31b2979c45aad0064c74aa938f91cfd4b22 plus the scoped preparation diff
- environment: Windows; Node 24.11.1 / npm 11.6.2; PGlite memory; DATABASE_URL empty; telemetry disabled
- check: preparation verification
- command: `node --import tsx --test --test-concurrency=1 tests/scraper/notice-collector.test.ts tests/scraper/notice-probe.test.ts`; `npm run check:harness`; `npm run typecheck`
- result: PASS
- exit_code: 0
- acceptance_criteria: AC-1 through AC-5
- observed: 10 focused tests PASS, zero network attempts; actual readiness/upsert/date-repair under source RLS; one synthetic insert and zero new rows on replay; first_seen_at and other source unchanged; role/private-data denials; Probe unchanged. Harness 23 contracts/52 boundary fixtures and typecheck PASS.
- evidence: local focused verification; CI and independent review pending
- limitations: policy/robots inspection, real credentials, pooler role/TLS, live parser/storage and both feeds require operations approval.

## Independent review and operational read-only checks

- recorded_at: 2026-10-26T20:56:00+09:00
- subject_commit: 3987677c48ef6bab9708c0617695c595db926437
- check: fresh-context review of full base ee6dc31b2979c45aad0064c74aa938f91cfd4b22...3987677c48ef6bab9708c0617695c595db926437
- result: PASS
- observed: independent reviewer reproduced all 10 focused tests; no blocking findings. Additional offline catalog check found no collector-accessible non-system SECURITY DEFINER functions. Exact grants, seven policies, workflow guards and prior 45 migration blobs/hash entries verified. All 46 manifest hashes match.
- limitations: this is an independent code review, not a GitHub APPROVED review or live operation. Exact-head CI is pending. Subsequent documentation-only checkpoint records this evidence and the locally verified psql entry path; runtime files stay identical.

Read-only Hosted query: Auth users 2, app accounts 2, subscriptions 8, knu-haksa subscriptions 2, notices 0, collector role absent, Probe NOLOGIN and four target tables RLS enabled. No row values or credentials retrieved. GitHub workflow list confirms `scrape.yml` remains `disabled_manually`; the new workflow has not been dispatched. Existing 45 migration hashes verified unchanged. Local no-network disposable `psql --version` returns 17.11; no database server/remote connection started.

Earlier fixture corrections: SET ROLE retained the memory owner's ability to switch roles, so the direct-role denial now uses session authorization and closes that fixture. PGlite session reset did not restore its initial owner; no Hosted inference is made. The Next ProcessEnv type required NODE_ENV in a synthetic object; the guard now accepts a narrow string map. The earlier failures are resolved by the observed rerun above. No application/scraper/Auth change was needed.

## First Hosted failure diagnosis and read-only recovery change

- recorded_at: 2026-10-27T00:11:00+09:00
- subject_commit: 43aaff8a14ce05009756be3cddbbe43d15e438f8 (current main) plus fix/48-collector-preflight-diagnostics scoped diff
- environment: GitHub Actions Ubuntu Node 24; Supabase aichive-demo read-only project metadata
- check: first live workflow #40323816175 (run 1)
- command: Actions manual `notice-haksa-once.yml`, approved source with pinned main SHA; read-only aggregate Supabase metadata and scoped logs
- result: FAIL
- exit_code: 1
- acceptance_criteria: [AC-5, AC-6]
- observed: install succeeded; combined preflight/collection command failed with `COLLECTOR_PREFLIGHT_OR_EXECUTION_FAILED` in approximately one second. No evidence of a school HTTP request. Hosted role exists with LOGIN, 1 connection, no elevated flags/memberships and seven dedicated RLS policies; existing notices 0; eleven source registrations preserved. GitHub Secret value not read. Relevant Supavisor logs show no collector connection during the failed run, but log absence alone does not identify the root cause.
- evidence: https://github.com/lgm645/aichive/actions/runs/40323816175; role/policy/count aggregate from management read-only query (no row values).
- limitations: exact failure stage unknown; pooler reachability/secret formatting unverified.

- recorded_at: 2026-10-27T00:11:00+09:00
- subject_commit: fix/48-collector-preflight-diagnostics (remote branch; final SHA/CI pending)
- environment: GitHub contents API; no local CI/database/network test run
- check: scope review of diagnostic code/workflow/tests
- command: inspect proposed one-source workflow `diagnostics_only` default and test assertions
- result: NOT_RUN
- exit_code: null
- acceptance_criteria: [AC-6]
- observed: the proposed mode calls validation, role identity, read-only `db:check`, then exits before any scrape; failure messages expose fixed stages and allowlisted codes only. Deterministic negative tests added.
- evidence: planned Draft PR and CI pending.
- limitations: source edits not yet accepted by CI; Hosted diagnostic and live collection have not been dispatched again.
