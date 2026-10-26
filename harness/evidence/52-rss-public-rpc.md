# Task #52 Evidence — RSS public RPC and deployment boundary

## Scoped code review (2026-10-26 KST)

- Task: https://github.com/lgm645/aichive/issues/52
- Base SHA: `0a0f91df275645064ffc65ba3ea0b93911064c11`
- Branch: `fix/52-rss-public-rpc`
- Modified paths: `src/app/feed.xml/route.ts`, `tests/app/rss-feed.test.ts`, `DEPLOY.md`, task contract, this evidence document.
- Production DB/Auth/Secrets settings: **NOT_CHANGED**.
- Scraper/11-source integration and workflows: **NOT_CHANGED**.
- PR #51, Issue #32, PR #35, `notice_all`: **NOT_CHANGED**.

## Tests and acceptance status

| Check | Result | Observation / limitation |
| --- | --- | --- |
| AC-1, route static inspection | PASS (read-only code inspection) | The RSS route imports `publicFeed` via anonymous Supabase SSR client and queries pages 1 and 2 at most; no `getNoticesCached` or direct DB driver. |
| AC-2/3, deterministic offline test source | WRITTEN, NOT_RUN | `tests/app/rss-feed.test.ts` checks 100-item cap, XML escaping, relative `knu-main` redirect, canonical origin, cookie isolation, invalid filters and provider failures. Awaiting exact-head CI execution. |
| AC-4, forbidden-area review | PASS (file-scope inspection) | Source scraping and live backend remain unchanged. `DEPLOY.md` now prohibits direct Postgres credentials in Vercel and Hosted `db:init`. |
| Focused local test | NOT_RUN | GitHub connector workspace only; no local repository checkout or test runtime used. |
| Harness, typecheck, full test, production build | NOT_RUN | To be run by GitHub Actions for the final PR HEAD with a PGlite memory DB and no production credentials. |
| Live RSS/browser/Hosted RPC | NOT_RUN | Requires separate deployment authorization and approved environment. |
| Fresh-context independent code review | NOT_RUN | Awaiting reviewer and human merge approval. |

This document distinguishes implementation from verified behavior; CI and review results must be recorded on the PR or here once observed. A passing CI does not validate real Auth redirects, live RSS data, notices collection, or deployment.
