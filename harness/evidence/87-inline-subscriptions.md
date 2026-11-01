# Evidence #87: Inline subscriptions

- Subject: e823f82ea6ff941e0310e75d35d80acffce68365 plus the explicit uncommitted Issue #87 subscription UI/action/test diff.
- Environment: Windows; Node 24.11.1; npm 11.6.2; DB_DRIVER=pglite, PGLITE_DATA=memory://, DATABASE_URL unset, NEXT_TELEMETRY_DISABLED=1.
- PASS: npm ci --no-audit --no-fund; exit 0, 80 packages installed.
- NOT_RUN: broad integration suites, production DB writes and scraping; excluded by the user's minimal-verification request and environment isolation.
- Recorded at: 2026-11-02T05:49:10+09:00.

## Verification

| Result | Check / command | Observed | Acceptance |
| --- | --- | --- | --- |
| PASS | npm run check:harness | Exit 0; 38 contracts, links/boundaries and 52 deterministic fixtures. | AC-3 |
| PASS | npm run typecheck | Exit 0 after correcting a test-helper parameter type. | AC-1–3 |
| PASS | node --import tsx --test tests/app/subscription-actions.test.ts tests/app/subscription-form.test.ts tests/app/readable-ui.test.ts | Exit 0; 19/19 tests. Real route composition with synthetic account/RPC verifies JSON booleans/cookies/private headers, exact Unicode IDs, origin/account/form rejection and legacy redirects. Client handler regressions cover duplicates, confirmed toggles, failures/retry, timeout, unmount and inactive sources. | AC-1–3 |
| PASS | npm run build | Exit 0; Next 16.4.3 production compile, TypeScript and route generation. Safe memory environment, no app credentials. | AC-1–3 |
| PASS | node --import tsx .recon/inline-subscription-smoke.cjs | Exit 0; disposable Edge 156 with real React/SubscriptionForm and a local mock HTTP server: subscribe/unsubscribe, duplicate prevention, 429/retry, exact Unicode ID, same document/URL/query/scroll, three refresh calls and no horizontal overflow at 390px. | AC-1–2 |
| PASS | impeccable.cmd detect --json on shared.tsx, message.tsx, subscription-form.tsx | Exit 0; empty findings. | AC-2 |
| PASS | git diff --check and focused diff review | No whitespace errors. Review confirmed only declared paths, existing server authorization/RPC unchanged, no dependencies/schema/collector changes, and no credentials or raw logs staged. | AC-3 |

Browser fixture and 390/1280 captures are local ignored artifacts under .recon, not committed evidence or production data. The interactive smoke stubs Next router.refresh and the persistence endpoint; it proves client behavior, not an actual account/DB or RSC refresh integration. Visual inspection confirmed button/status wrapping; its CSS is a synthetic unscoped rendering. An optional additional CSS-module SSR preview was BLOCKED by localhost access between execution contexts and stopped; do not treat it as visual PASS.

Broader automated suites run in repository CI when the PR is pushed; no extra live/integration suites are requested locally. Scoped self-review found no mandatory issue; independent review was not run. The user explicitly approved PR #88 main merge and service deployment on 2026-11-02. Release/merge receipts are recorded in the PR and reported after observing them.

## Remote checkpoint

- PASS: f6e099e0b158ef051c8c63c2c1cf19d5b97c80f1 local HEAD equals confirmed remote fix/87-inline-subscriptions; clean scoped worktree after commit. Application/test contents match the locally verified diff.
- PR: https://github.com/lgm645/aichive/pull/88. Initial code CI: https://github.com/lgm645/aichive/actions/runs/41349006704 (pending at this metadata update).
- Intended release: Vercel aaa124 / aichive, project prj_fBb8MKfCf3BoUCuETO0qkkzBxpgM, Production from approved main merge. No manual environment/configuration change or migration.
- FAIL: final metadata HEAD 0136eb9ff586b90ea4d43f6e504ba72e99b65b04 CI https://github.com/lgm645/aichive/actions/runs/41349224982. The existing entry-flow VM allowlist still expected ./pending-form and rejected the new ./subscription-form dependency at module load. Updated only that fixture's dependency map, loading the real extracted Message; application code is unchanged. The earlier f6e099e code run was cancelled by the metadata push, not a passing CI result.
- PASS: 0136eb9ff586b90ea4d43f6e504ba72e99b65b04 plus the explicit entry-flow fixture diff; node --import tsx --test tests/app/entry-flow.test.ts tests/app/subscription-actions.test.ts tests/app/subscription-form.test.ts tests/app/readable-ui.test.ts; exit 0, 25/25 tests. No additional application code or build change; final CI rerun required.

## Initial check

- FAIL, corrected: task/evidence linkage initially did not match the checker's required plain relative path. Final harness PASS above supersedes it.
- FAIL, corrected: initial typecheck used a self-referential test-helper parameter name, and initial route fixtures used a non-UUID account ID. Only test setup changed; final focused tests/typecheck PASS above.
- BLOCKED, resolved: restricted Windows build could not create a temporary junction. The same npm run build and memory DB settings succeeded outside that restriction; no source/dependency workaround.

Use the [task contract](../tasks/87-inline-subscriptions.md).

## Final release receipt — 2026-11-02 (Asia/Seoul)

- PASS: exact final code/test PR HEAD 4e85bfda481c0b54cf271d962a99d6fea2a89bd1 CI https://github.com/lgm645/aichive/actions/runs/41349800201. Harness/typecheck/npm test/build all SUCCESS; 316 tests, 316 pass, 0 fail. This supersedes the failed fixture-mapping run above.
- PASS: user-approved PR #88 squash merged at 2026-11-02T06:05:19+09:00 to 65b68cc732cb19702b2145c44d4b5dfb6e74b647. GitHub MERGED, Issue #87 CLOSED, actual remote main SHA equals fetched origin/main. No application/test changes between the tested PR HEAD and squash merge.
- PASS: Vercel Production dpl_rYnkbC9mBrXj8dXVUg6C9VhcFUWe READY, git main SHA 65b68cc732cb19702b2145c44d4b5dfb6e74b647, aliasError null. Aliases include https://aichive-eight.vercel.app and existing project/main aliases. Deployment: https://vercel.com/aaa124/aichive/rYnkbC9mBrXj8dXVUg6C9VhcFUWe.
- PASS: public GET https://aichive-eight.vercel.app/notices/sources returned 200; source-management heading and guest login prompt present. No production account/subscription mutation performed.
- This final receipt commit changes Task/Evidence only after the release; it is not another application release and was not rerun through the full suite. The tested PR HEAD, deployed merge SHA and linked release receipt remain authoritative.
