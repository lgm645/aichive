# Task #121: Collector connection and schedule reliability

## Contract

- Issue: https://github.com/lgm645/aichive/issues/121
- Product requirement/decision: User authorized applying and deploying the recommended connection diagnostics, evidence-supported execution-environment remedy and schedule-gap mitigation on 2026-11-10. Preserve SPEC D-12/D-13 and the existing eleven sources.
- Outcome: Scheduled connections identify DNS/TCP/TLS progress safely; a bounded credential-free comparison guides the runner choice; additional scheduled opportunities reduce recovery gaps without claiming punctual delivery.
- Base commit: 9a4f68f1db619c6008b4056c365c523d87632bb0
- Dependencies: Existing pinned Undici 7.30.1, source/host leases and pacing, reviewed collector SHA, standard GitHub runners in the existing account and linked AICHIVE Vercel project.
- Allowed modification areas: scripts/collector-transport.ts and connection/network diagnostic helpers, scripts/notice-collection-due.ts; .github/workflows/notice-hourly.yml; focused tests/scraper/**; docs/development/NOTICE_HOURLY.md, docs/PROJECT_STATE.md; this task, evidence and ExecPlan.
- Forbidden modification areas: Sources/URLs/adapters/IDs, database/schema/migrations/roles, manual refresh behavior, feed/UI/Auth/Q&A/timetable/admin, dependencies, notice_all, new credentials or paid infrastructure.
- Non-goals: New sources, generic proxy/SSRF endpoints, retry/request-budget increases, hiding partial failures, guaranteed cron punctuality, automatic broad reruns.
- Acceptance criteria:
  - AC-1: Scheduled connections report fixed allowlisted hostname, DNS/TCP/TLS progress and bounded timings/cause codes, with no addresses, URLs, raw errors, credentials or response bodies. Diagnostic sink failures cannot change collection results.
  - AC-2: An explicit manual network-only mode compares standard hosted execution environments, without database secrets/access, HTTP requests or writes; only four registered diagnostic hosts and bounded verified TLS connections are possible.
  - AC-3: Choose the scheduled runner from observed diagnostics and retain the 20s connection/30s request/180s source/600s batch limits, three attempts, per-host pacing, write fences and truthful partial failures. No global/manual transport changes.
  - AC-4: Increase scheduled opportunities within existing infrastructure, but defer when an actual scheduled collection started within50 minutes; skipped/diagnostic workflows never prove collection freshness. Preserve the single scrape concurrency group and disabled/policy/reviewed-SHA gates. API failures fail closed. Document that GitHub can delay/drop schedules.
  - AC-5: Safe harness/typecheck/tests/build and exact-head CI pass; review the full main...head diff. Merge and deploy the reviewed result under the user's authorization, switch the collector pin, and verify readiness plus one bounded collection/public health.
- Required verification: Node 24.11.1/npm 11.6.2; npm ci; DB_DRIVER=pglite, PGLITE_DATA=memory://, DATABASE_URL empty; focused offline tests and npm run verify. Live probes/collection are separate authorized release evidence, never harness tests.
- Approval boundaries: User authorized implementation, merge, deployment and existing-scope operational validation. No new paid service, scheduler provider, credential, schema/role or source expansion is authorized. Reassess with a concrete proposal if those become necessary.
- ExecPlan: ../../docs/exec-plans/121-collector-network.md
- Evidence: ../evidence/121-collector-network.md

## Checkpoint

- State: complete
- Branch: fix/121-collector-network
- Last remote checkpoint SHA: 35e324bfdd2601e462327050adad7e4c203c3216 (confirmed reviewed PR122 head; this operational receipt follows on the retained recovery branch)
- Last verified commit SHA: 67257a8bababe14bfb80e3092f47793a2909b39e (main CI424 PASS, production READY, due/readiness PASS, collection11/11 and all public timestamps advanced)
- Last completed milestone: User-authorized PR122 squash merge and deployment completed. Reviewed pin activated with prior enable/policy/pagination scope preserved. One collection succeeds11/11,47 HTTP OK and24 complete DNS/TCP/TLS connection records; public health is normal for all eleven sources.
- Next exact action: None for approved implementation and initial operational acceptance. Observe ordinary scheduled opportunities through existing status/diagnostics; sustained reliability and any later evidence-supported network remedy remain separate from this snapshot. Source expansion is deferred.
- Blockers: none
- Checks still required: None for the approved change and initial release validation. Punctual scheduling and a sustained failure-rate reduction remain unestablished.

## Implementation discoveries

- 2026-11-10: Runs 42582550873 and 42677159239 used reviewed pin 0a4b056; all 39 failed requests were CONNECT_TIMEOUT, with the same six sources on www/home.knu.ac.kr failing all three attempts. Library also failed after partial pagination in the second run.
- 2026-11-10: User confirmed web refresh at 09:09 KST; all eleven public success timestamps advanced. Time and execution environment both differ from the failed scheduled runs, so this does not establish IP blocking.
- 2026-11-10: AICHIVE's linked Vercel team is Hobby, whose legacy Cron Jobs allow daily frequency only. An hourly Vercel migration would require a different scheduling design; do not silently add a paid plan or another provider.
- 2026-11-10: Repository metadata confirms private visibility. Standard runners consume the existing account's Actions allowance; do not assume public-repository free usage or select a more expensive permanent runner without considering that constraint.
- 2026-11-10: Network comparison 42729388455 succeeds for all four hosts on Linux/Windows/macOS. This snapshot does not justify changing the permanent runner or prove a sustained network block. Retain Ubuntu; add phase visibility and a second schedule opportunity with an actual-attempt interval guard, rather than doubling ordinary source traffic.
- 2026-11-10: PR122 head35e324b and main67257a8 have identical tree12877c4fb18bbcf9ab0003191df6b77ca6f12ca2. Both CI runs pass424 tests. Readiness42732316281 verifies actual due-check API/token/output and DB readiness with zero source HTTP records while disabled. Live42732497014 finishes10:01:54KST with11/11 success,47 HTTP OK,24 ready/OK connections and no retries/failures; all24 records have DNS/TCP/TLS durations.
- 2026-11-10: Rollback must coordinate the previous workflow definition9a4f68f with prior pin0a4b056 while disabled. The old executable has no due helper; pin-only rollback would fail the new workflow's guard. No schema, credential or data rollback is required.
