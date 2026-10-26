# Evidence #46: Isolated local MVP journeys

Subject base e179b8588ec4c787c99d0f1649d00c1f7ff1c6f1. [Contract](../tasks/46-mvp-local-journeys.md).

## Local integration checkpoint — 2026-10-26

- Subject: `e179b8588ec4c787c99d0f1649d00c1f7ff1c6f1`; only this Task/Evidence are uncommitted. App, tests, configuration and SQL are unchanged.
- Environment: Windows, Node24.11.1, npm11.6.2, pinned Supabase CLI2.120.0, fresh Docker Linux stack, real local PostgreSQL/Auth/Storage and Next production server. No hosted access or upstream collection.
- Preparation PASS: Unique generated stack with no remote link; original 44 migrations plus existing test bootstrap. Initial Auth users/accounts/subscriptions/notices/Storage objects all zero, migration ledger45. Local production build exit0; control PING and HTTP routes ready.
- Existing test helper validates generated project identity and fixed loopback API54321/DB54322/mail54324; app origin localhost3100. Local keys are derived in memory. Node fetch/socket guard blocks external destinations. Synthetic notice HTML replaces upstream fetching. This is not an OS firewall or hosted test.

| Existing suite | Command after guarded local environment setup | Result | Observed |
| --- | --- | --- | --- |
| Notice provider | `node --import tsx tests/notices/integration/local.ts provider` | PASS, exit0, 10 groups | 93 synthetic notices; stable IDs/first_seen, dedup/re-crawl, Korean search, feed isolation, subscription races, source/default management, Unicode identifiers, withdrawal boundaries |
| Notice HTTP | `node --import tsx tests/notices/integration/local.ts http` | PASS, exit0, 7 groups | Real GET/render/POST303/cookies, owner/Origin/input denials, no identifier leaks, exact persisted subscriptions/defaults/catalog pages, zero source-fetch sentinel calls |
| Q&A provider | `node --conditions=react-server --import tsx tests/qna/integration/provider.ts` | PASS, exit0, 7 groups | Questions/typed answers, private PNG evidence proxy, direct Storage denial, Korean search/pages, write concurrency, restriction/withdrawal |
| Q&A HTTP | `node --import tsx tests/qna/integration/http.ts` | PASS, exit0, 5 groups | Native forms/cookies, forged input and malformed image denial, exact PNG/JPEG bytes, refresh and archive preservation |
| Acceptance provider | `node --conditions=react-server --import tsx tests/qna/integration/acceptance.ts` | PASS, exit0, 8 groups | Owner selection/change/cancel, snapshot/history, concurrent selection/edit/lifecycle locking, pinned pagination |
| Acceptance HTTP | `node --import tsx tests/qna/integration/acceptance-http.ts` | PASS, exit0, 4 groups | Owner controls, exact historical evidence, 41-answer pagination, stale/withdrawn denials |
| Reporting provider | `node --conditions=react-server --import tsx tests/qna/integration/moderation.ts` | PASS, exit0, 7 groups | Reporter eligibility/dedup/quotas, scoped moderation, content hiding/restoration, safe recourse, concurrent authorization |
| Reporting HTTP | `node --conditions=react-server --import tsx tests/qna/integration/moderation-http.ts` | PASS, exit0, 6 groups | Real report/review/hide/restore/recourse forms, receipts/privacy, pending-conversion disclosure and finalization, revoked capability denial |
| Member verification | `node --conditions=react-server --import tsx tests/auth/integration/verification.ts` | PASS, exit0, 13 groups | Actual local upload/reviewer approval/rejection/reapplication/revocation, private Storage denials, expiry/deletion/retry, concurrent reviewer/cleanup leases, elapsed60-second proof access expiry |

AC-1/AC-2/AC-3 PASS: nine suites,67 groups, all exit0 and no external-request guard violations. Test labels saying “production HTTP” mean the local production build, not a deployed/hosted environment. Previous hosted Auth E2E evidence is untouched.

Retained setup failure: first reporting HTTP invocation exited1 before tests because the temporary command omitted `--conditions=react-server`. A no-I/O import of the conversion module reproduced the Server Component boundary error. The corrected existing documented command passed; this is an invocation repair, not evidence of an app fault. Raw output was suppressed and no original application/test file was changed.

AC-4 PASS: final read-only local counts are zero for Auth users, sessions, unrevoked refresh tokens, app accounts, subscriptions, notices, Storage objects, Q&A questions/answers, report cases, verification applications/proofs. SHA-256 comparison confirms all44 original migrations unchanged. Git comparison against the subject confirms no src/tests/supabase/scripts/package changes. No hosted preservation re-query was necessary because no hosted target was used.

Owned app/control process stopped; ports3100/54321–54324 have no listeners and no owned containers remain. CLI `stop --project-id <generated-local-id> --workdir <generated-local-root>` exited0; no `--all` or `--no-backup`, so unrelated stacks and existing volumes are preserved. CLI telemetry was disabled for operational commands. An initial sandboxed `stop --help` failed on the CLI telemetry file; repeating help with telemetry disabled succeeded. Secrets, fixture identities and raw output stay out of committed evidence.

V0: `npm run check:harness` and `git diff --check` PASS on this documentation diff, explicit pglite/memory environment with DATABASE_URL removed. No code changed, so the local unit/type/build checks already established for main were not needlessly repeated; the local production integration build above is separate evidence. Required final-head CI and review receipts belong on the PR.

Actual browser interaction is BLOCKED by browser-tool initialization; real collection, hosted storage/CDN, operator provisioning, deployment and human merge are NOT_RUN. These checks establish local integration of the existing main backend; they do not cover the unmerged PR43/45 interfaces or prove an operationally deployed MVP.
