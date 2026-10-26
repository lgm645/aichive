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

Earlier fixture corrections: SET ROLE retained the memory owner's ability to switch roles, so the direct-role denial now uses session authorization and closes that fixture. PGlite session reset did not restore its initial owner; no Hosted inference is made. The Next ProcessEnv type required NODE_ENV in a synthetic object; the guard now accepts a narrow string map. The earlier failures are resolved by the observed rerun above. No application/scraper/Auth change was needed.
