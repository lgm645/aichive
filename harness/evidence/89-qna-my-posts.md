# Evidence #89: My Q&A posts

See the [task contract](../tasks/89-qna-my-posts.md).

- Recorded at: 2026-11-04T18:08:25+09:00.
- Subject: base 65b68cc732cb19702b2145c44d4b5dfb6e74b647 plus the explicit Issue #89 implementation diff.
- Environment: Windows, Node 24.11.1, npm 11.6.2, PGlite memory, DATABASE_URL unset, telemetry disabled. Synthetic Edge and fixtures used only loopback.

| Check | Result | Observation |
| --- | --- | --- |
| npm ci --no-audit --no-fund | PASS | Exit 0; 80 packages installed from the lockfile. |
| npm run check:harness and npm run typecheck | PASS | Exit 0; 39 contracts, 52 boundary fixtures, no type errors. |
| node --import tsx --test --test-concurrency=2 tests/qna/my-posts.test.ts tests/auth/migration.test.ts tests/app/navigation-visibility.test.ts | PASS | Exit 0; 11 tests passed. Checks include identity and visibility gates, stable paging, correct answer page, checksum/forward migration and existing navigation. |
| node --import tsx --test tests/qna/my-posts.test.ts | PASS | Exit 0; 2 tests passed after strengthening the fixture to insert posts before applying the feature migration. Two accounts stayed isolated. Guest, unconfirmed, withdrawn, forged filter, invalid page and raw table read were denied. |
| node --import tsx .recon/qna89-smoke.cjs | PASS | Exit 0. Synthetic Edge 156 rendered the real Q&A layout/page and CSS at 390 and 1280 px. Checked selected views, question/answer destinations, view-preserving pagination, empty recovery and the guest login return. Captures were inspected. Browser substitutes auth/reads. |
| impeccable detect on changed Q&A UI | PASS | No new findings. One advisory about a pre-existing .4rem radius in the shared stylesheet. |
| Scoped diff review | PASS | Forward migration adds one read-only function. Existing migration hashes and grants remain intact. The RPC accepts no owner input, uses the existing active-account and visibility functions, and returns five fields. |
| Full suite and production build | Pending | Use the repository CI run for the final PR head. |
| Supabase hosted integration and production rollout | NOT_RUN | Isolated model verification only. Production rollout requires separately authorized migration and release. |
