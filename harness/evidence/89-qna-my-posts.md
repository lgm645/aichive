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
| Full suite and production build | PASS | PR #90 head ffb9f53758c54c9af3cf5f620f78d68be99470b5 passed [CI](https://github.com/lgm645/aichive/actions/runs/41805162181), 318/318 tests, types, harness and build. The migration filename adjustment needs its own final CI. |

## Production rollout — 2026-11-04 KST

- The user approved the rollout of PR #90. AICHIVE's documented Production Supabase project, aichive-demo (hxxlyxcgkioadpqzdgnj), was healthy and contained the required private tables and functions, with 50 ledger rows through manual_notice_refresh.
- PASS: Applied the exact reviewed SQL (SHA-256 4a4c9f222a199f6bf1d8bc4d0285f874c1f245ce476bc209418df1b43bf1b1e7) with Supabase apply_migration. PostgreSQL reported the same function body and an empty search path. Only authenticated may execute. Anonymous and service_role cannot execute, and authenticated has no direct SELECT grant on the questions/answers tables. No live content was read for verification.
- Supabase registered qna_my_posts as 20261104092335, the sole new ledger row (51 total). Automatic review rejected a direct ledger version change because it was a separate Production bookkeeping mutation. The operation did not run. The feature branch adopts the recorded version in its filename and manifest, preserving the exact reviewed SQL hash.
- PASS: The complete 51-entry hosted migration history matched the repository filenames, with zero differences. Five focused memory tests passed after the filename and manifest update.
- PASS: Final PR HEAD c60cf91ecd707b04e9faf5edc9dcb83d65a6ba3b passed [CI](https://github.com/lgm645/aichive/actions/runs/41807397499), 318/318 tests, types, harness and build. PR #90 merged at 2026-11-04T18:32:38+09:00. Remote main is df1cc44843f02985bd33eb13f864f9be31344300. Application and migration content match the tested PR. Issue #89 is closed.
- PASS: [Vercel Production](https://vercel.com/aaa124/aichive/9ZCCnFXPjYEhHwkierC3G8qeSa8k) is READY. Its commit is df1cc44843f02985bd33eb13f864f9be31344300 and aichive-eight.vercel.app resolves to it with no alias error.
- PASS: Public GET /qna, /qna/my-posts and /qna/my-posts?view=answers returned 200 with private/no-store and the new menu. Both list views showed login without returning personal content, and retained the chosen view in the login return path. Authenticated ownership and results were tested in the isolated fixture. Live account/content access was not used.
- This final Task/Evidence update is a post-release branch receipt, not a change to the deployed commit.
