# Verification for #103

- Recorded at: 2026-11-05T10:38:16+09:00.
- Subject: `92faeb1a23e98ab90cf17e3667d8c0a6520d8d1c` plus this PR's scoped token and regression changes.
- Environment: Windows, Node 24.11.1 and in-memory PGlite for automated tests.
- PASS (0), AC-1/AC-2: `npm run check:harness`, `npm run typecheck`, and `node --import tsx --test tests/scraper/list-pagination.test.ts tests/scraper/hourly.test.ts tests/notices/manual-collection.test.ts`. Fourteen focused tests passed. The AI major fixture accepted only its configured table, board code, menu and site-code shape and rejected detail or cross-origin requests.
- PASS, AC-1/AC-3: Limited public-list inspection under the operator's source-permission attestation. KOSAF page 2 had 10 IDs absent from page 1. With the compatible token, the AI major page 2 returned 12 parsed rows, 9 with IDs absent from page 1. Only aggregate counts and routing shape were retained. Inspection made no AICHIVE writes.
- PASS, AC-3: KOSAF was enabled in scheduled pagination after [read-only readiness](https://github.com/lgm645/aichive/actions/runs/41902458007) on the previous pin.
- NOT_RUN: First scheduled collection of the updated AI major implementation. Exact-head CI and collector rollout follow.
