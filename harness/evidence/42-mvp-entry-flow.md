# Evidence #42: MVP entry flow

Base: e179b8588ec4c787c99d0f1649d00c1f7ff1c6f1. [Contract](../tasks/42-mvp-entry-flow.md).

| Check | Result | Scope |
|---|---|---|
| Clean main base | PASS | Independent branch; PR41 preserved |
| Legacy entry gap | PASS | Root calls legacy DB loader and prints raw DB error; current RPC-backed public feed already exists |
| Entry and notices regressions | PASS | 12/12; route/filter/dependency boundaries, rendered navigation/guest/withdrawn/error states, existing notice read/feed/subscription RPCs in memory |
| Typecheck / Harness | PASS | tsc --noEmit; 19 contracts, 52 deterministic boundary fixtures |
| Production build | PASS | Safe memory DB and deliberately invalid local Auth config; no actual Supabase credentials used by the app |
| HTTP smoke | PASS | Root 307 preserves allowed filters; notices/all, qna and login 200; safe unavailable state and current menu links; owned server stopped and port3210 released |
| Browser visual/click verification | BLOCKED | Computer Use initialization failed: kernel assets path unavailable; no visual PASS claimed |
| Local full provider integration | BLOCKED | Docker daemon is not running |
| Hosted Auth/data/collection/deployment | NOT_RUN | Deferred human/operational gates |

Previous hosted Auth E2E results are preserved and are not rerun or reclassified by this task.

Recorded 2026-10-26T10:16:00+09:00. Subject: base SHA above plus the uncommitted Issue42 allowlisted diff. Environment: Windows, Node24.11.1/npm11.6.2, DB_DRIVER=pglite, PGLITE_DATA=memory://, DATABASE_URL empty, telemetry disabled. Auth config was overridden with loopback URL and replace-offline-disabled key; .env.local was not edited.

Commands: node --import tsx --test tests/app/entry-flow.test.ts tests/notices/read.test.ts tests/notices/subscriptions.test.ts tests/notices/feed.test.ts; npm run typecheck; npm run check:harness; npm run build. All final exit codes0. AC1–6 verified at the scoped offline level; exact-head CI/review pending.

Local production HTTP smoke used a temporary, untracked helper with external fetch/socket denial and invalid Auth config. No external request was attempted; root query unknown keys were removed and allowed values retained. This verifies routing/server rendering, not hosted authentication, populated data, actual browser layout or deployment. Initial sandbox build failed on Windows junction permission and first sandbox HTTP readiness timed out; the same safe build/server checks passed outside the sandbox. No application workaround was introduced.

CI122 at ff655983d219caf85d3fe3d65e6f63a793e01a91: FAIL in Harness (invalid checkpoint State); later steps skipped. The previous local Harness PASS preceded the final checkpoint wording. Corrected the documentation field to the allowed ready-for-review value; application/test code is unchanged. Final-head CI remains required.
