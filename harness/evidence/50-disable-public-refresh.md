# Evidence — Disable public /api/refresh

[Task](../tasks/50-disable-public-refresh.md) · [Issue #50](https://github.com/lgm645/aichive/issues/50)

## Scope and initial review

- Base: main `0a0f91df275645064ffc65ba3ea0b93911064c11`.
- Existing `src/app/api/refresh/route.ts`: unauthenticated POST called `claimRefresh`, then `runScrape({ trigger: "manual", concurrent: true, delayMs: 0 })`. Cooldown was not an authorization check.
- Existing `RefreshButton` checks `response.ok` for availability and disables the button when GET fails. The component is preserved.
- No scheduled or source-bounded GitHub Actions workflow depends on the API route. All 11 source adapters, the bounded collector workflow and stored notice data remain outside this change.

## Change and focused offline coverage

- GET/POST now return a deterministic `403` and `{ "ok": false, "code": "REFRESH_DISABLED" }`.
- Both responses include `Cache-Control: no-store`.
- Route no longer imports Next cache, DB, collector, or exception handling helpers; it does not read environment variables.
- `tests/app/refresh-api-disabled.test.ts` verifies both handlers across repeated calls, response shape and cache header, static module purity checks and legacy button disabled-state contract.
- No credentials, Hosted DB operations, real Auth request, network collection or deployment are needed to exercise the focused test.

## Verification ledger

| Check | Status | Notes |
| --- | --- | --- |
| Focused offline unit test | PENDING | To be run by exact PR-head CI |
| Full unit tests / harness / typecheck / build | PENDING | GitHub Actions CI |
| Scope diff against exact base | PENDING | Review only four contract files |
| Separate independent review | NOT_RUN | Requires a separate reviewer or human review |
| Actual scraper DB/Auth/school requests | NOT_RUN | Excluded |
| Public deployment | NOT_RUN | Requires separate approval |

This record distinguishes expected code behavior from tests not yet observed. Exact-head CI results and reviewer findings will be documented in the PR discussion.
