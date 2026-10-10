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

```yaml
recorded_at: 2026-10-10T13:34:43+09:00
subject_commit: 9d5fa0e7975abdbf01a07135ae896030d765c9aa plus integration-runner/runbook/evidence diff; application and canonical SQL unchanged
environment: dedicated loopback Supabase/PostgREST/Auth/Storage; production Next localhost:3100; disposable installed Edge 154.0.4258.62; pinned Node/npm
check: complete actual helpfulness and recovery validation
command: npm run test:qna:helpfulness; npm run test:qna:helpfulness:migrations; npm run test:qna:helpfulness:http; npm run test:qna:helpfulness:browser; npm run typecheck; node .recon/21-boundaries.mjs; six screenshot inspections
result: PASS
exit_code: 0
acceptance_criteria: [AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-8]
observed: Provider 9 groups passed, including actual RPC/RLS allowlist/eligibility, same/rival/replay/ABA votes, both held edit/vote and revoke/restriction/withdrawal orders, first-answer/edit races, official PNG-to-JPEG evidence retention and global 0/1/20/21/41 paging. All three forward versions proved populated failure rollback, ledger retry/repeat, pre-feature and post-vote dump/restore-forward, preserving 24 prior table snapshots and complete vote/acceptance history. HTTP 5 groups and Edge 6 groups passed native form/cookie/keyboard/pressed-state/stale feedback, current-only fresh revisions and historical counts, acceptance snapshot, sort-changing 41-answer navigation, private identity denial and 390px/320px controls. All six guest/member/history screenshots were inspected without clipping/overflow. Typecheck passed. Full main range plus owned files passed scope/whitespace/secret-pattern inspection; protected 001–029 files and hash entries matched main, all 32 hashes matched; dependencies/runtime/CI/Auth/Verification/Notices unchanged.
limitations: An intermediate provider attempt incorrectly expected voter-only unknown attribution cleanup to finish; runner now asserts existing pending behavior, then explicitly establishes trusted none for its synthetic fixture before completion. No Auth behavior changed. Generated fixtures/scratch databases/profiles were cleaned; repository DB/backups retained. Some acceptance/revision regressions passed; remaining regressions, final safe verification, exact code/final metadata CI and independent review are not represented by this record.
```

```yaml
recorded_at: 2026-10-10T04:38:27Z
subject_commit: 4616e345a3323c1215047822fd8156f39f577ca7
environment: GitHub ubuntu-latest; pinned Node/npm; safe in-memory CI
check: first code checkpoint CI
command: existing Harness quality workflow_dispatch; local npm run check:harness reproduction
result: FAIL
exit_code: 1
acceptance_criteria: [AC-8]
observed: Locked install succeeded. Harness stopped at Task checkpoint State verifying, which is not in the existing implementing/blocked/ready-for-review/complete vocabulary. The same failure reproduced locally; later CI steps were skipped. State was corrected to implementing without changing the checker or application.
evidence: https://github.com/lgm645/aichive/actions/runs/38024679120
limitations: This failed checkpoint is retained; replacement exact-head CI and final verification remain required. Independent review NOT_RUN.
```

```yaml
recorded_at: 2026-10-10T04:44:44Z
subject_commit: 5a7a1f66dff17d9defa65c3a7c68e67088fb3b4c
environment: Windows; Node 24.11.1/npm 11.6.2; TEST_CONCURRENCY=2; pglite memory:// and DATABASE_URL removed; separate dedicated loopback live target; Edge 154.0.4258.62; GitHub ubuntu-latest
check: final executor verification and independent-review preparation
command: npm run verify; sequential acceptance/provider/http/browser/migrations, revision/provider/http/browser, Q&A/provider/http/browser, Auth/provider/http/browser, Verification and proof-browser, Notice/provider/http/browser; node .recon/21-boundaries.mjs; local ledger/cleanup/stop checks; exact code workflow_dispatch and jobs GET
result: PASS
exit_code: 0
acceptance_criteria: [AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-8]
observed: Final exact-SHA safe verify passed all 140 tests (39 files, zero failed/skipped), typecheck, production build, 11 task contracts and 52 boundary fixtures. All 18 sequential live regression suites exited zero: acceptance 8/4/6 provider/HTTP/Edge groups plus populated recovery; revision 8/4/6; Q&A 7/5/7; Auth provider/HTTP/Edge with actual 60-second provider email expiry; Verification 13 and proof-browser 8 with real signed expiry; Notices 10/7/11 with synthetic ingestion and zero upstream requests. These live runs used the identical application/test tree at 4616e345a3323c1215047822fd8156f39f577ca7; only two Task/Evidence documents changed before the final verified SHA. All 001–029 SQL/hash entries match main, canonical hashes 001–032 match, full 39-file range respects allowed scope with no secret-pattern/whitespace findings or dependency/runtime/CI/Auth/Verification/Notice implementation changes. Local ledger exactly 32; generated Q&A/revision/vote/provider/scratch fixtures zero and all immutable guards enabled. Owned localhost app stopped after PID/parent confirmation; dedicated Supabase stopped without reset/no-backup, retaining backups. Exact code CI completed SUCCESS with install/harness/types/tests/build all successful.
evidence: https://github.com/lgm645/aichive/actions/runs/38024880337
limitations: Prior failed attempts are preserved above. Live tests used only isolated synthetic data, never production or notice_all. Accepted small-edit reset abuse, moving offset pages, unpublished-evidence compensation and unknown voter-only archive cleanup limits are recorded in Task/runbook. Independent review/PR/merge/Issue closure/deployment NOT_RUN. This record precedes its metadata-only publication commit; exact final metadata-head CI must be confirmed separately before handoff.
```
