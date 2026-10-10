# Issue #21 evidence

Observed results only; [Task](../tasks/21-qna-helpfulness.md) and [plan](../../docs/exec-plans/21-qna-helpfulness.md) own scope and approach.

```yaml
recorded_at: 2026-10-10T13:00:24+09:00
subject_commit: b115a536318c61751b761c4ea40b7972219c80b0
environment: Windows; Node 24.11.1; npm 11.6.2; read-only preflight; no DB access
check: baseline and human decision gate
command: git status --short --branch; git rev-parse HEAD; git ls-remote origin refs/heads/main refs/heads/feat/21-qna-helpfulness; authenticated GitHub Issue/actions GET
result: PASS
exit_code: 0
acceptance_criteria: [AC-4, AC-8]
observed: main/local SHA matched expected, clean worktree; Issue OPEN; exact main push Harness quality completed success. Human explicitly approved cosmetic-inclusive revision reset and first-answer question locking before implementation.
evidence: https://github.com/lgm645/aichive/actions/runs/38013319144
limitations: This is baseline CI and policy evidence, not feature verification. Separate independent review NOT_RUN.
```

```yaml
recorded_at: 2026-10-10T13:03:37+09:00
subject_commit: b115a536318c61751b761c4ea40b7972219c80b0 plus approved policy/contract diff
environment: Windows; Node 24.11.1; npm 11.6.2; pglite memory://; DATABASE_URL removed
check: policy publication and locked install/harness
command: npm ci --no-audit --no-fund; npm run check:harness; git diff --check; authenticated Issue #21 PATCH and GET
result: PASS
exit_code: 0
acceptance_criteria: [AC-4, AC-8]
observed: Approved policy replaced AC-4 and SPEC; Issue remained OPEN, exact body read back. Locked install added 80 packages; harness passed 11 task contracts and all 52 deterministic fixtures; whitespace clean.
evidence: https://github.com/lgm645/aichive/issues/21
limitations: Initial sandbox npm install exited with npm exit-handler error; authorized normal-network retry succeeded. Feature verification and independent review NOT_RUN.
```

```yaml
recorded_at: 2026-10-10T13:20:37+09:00
subject_commit: 0ea79ce62c571e2d54d7a3a381c46cc9b252698e plus uncommitted SQL/services/UI/tests diff (WIP)
environment: Windows; pinned Node/npm; pglite memory:// for ordinary checks, dedicated loopback Supabase for actual tests
check: implementation milestone verification
command: focused 23 Q&A tests; npm run verify (TEST_CONCURRENCY=2); npm run build (authorized retry); npm run typecheck; npm audit --omit=dev; npm audit; dedicated CLI migration up --local twice; npm run test:qna:helpfulness
result: PASS
exit_code: 0
acceptance_criteria: [AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-8]
observed: All 140 discovered memory tests passed; typecheck and harness/52 fixtures passed. Production build passed on normal host permissions. Both audits reported zero vulnerabilities. Dedicated local stack forward/repeat succeeded. Provider groups for privacy/eligibility, concurrent transitions, policy, edit/vote races, revoke/restriction races, first-answer locking and evidence retention passed.
limitations: Overall verify first build failed because sandbox denied Windows junction creation; authorized same-command build retry passed. Initial focused SQL parse error repaired before all 23 passed. Provider runner's overall result was FAIL at incorrect page>1 assertion for 21 total/20 regular pinned answers; assertion corrected, completion re-run pending. HTTP/Edge/recovery/commit CI and independent review NOT_RUN. This WIP result is not final verification.
```
