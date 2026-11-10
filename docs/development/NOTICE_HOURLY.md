# Hourly notice collection

[Task #65](../../harness/tasks/65-hourly-notice-refresh.md) · [Evidence](../../harness/evidence/65-hourly-notice-refresh.md)

GitHub Actions offers the bounded existing eleven-source collector at minutes17 and47 each hour. A read-only guard skips collection if an actual scheduled collection step started within50 minutes, retaining approximately hourly source traffic while adding a recovery opportunity after missed dispatches. It examines up to20 runs and ten jobs responses, excluding manual diagnostics and deferred/skipped collection steps. A failed API check fails closed before the credential-bearing collection step. A deferred workflow is not a successful collection and does not advance health timestamps. GitHub may still delay or omit either opportunity. Under [Task #81](../../harness/tasks/81-manual-notice-refresh.md), an explicit authenticated manual POST also collects, using its separate gated notice-only runtime role. GET/F5 remains read-only and preserves feed filters. Actions retains its own collector credential; Vercel receives only the separate manual role. Follow the [coordinated activation sequence](NOTICE_COLLECTION.md#manual-refresh-activation-and-recovery); scheduled and manual callers must share compatible source leases, fenced writes and host pacing.

## Runtime contract

- `.github/workflows/notice-hourly.yml` accepts `schedule` and operator `workflow_dispatch` on main only. Manual dispatch defaults to read-only diagnostics. An attempted run may not be rerun through GitHub's retry control; deliberate later dispatch is a new run.
  Read-only readiness also verifies the Actions due-check API/token/output path, regardless of whether a collection is currently due; it still never requests a notice or writes collection data.
  The separate explicit `network_only=true` mode can also run from a reviewed task branch. It skips the collector entirely, receives no database credentials, and compares four code-registered hosts on standard runners using DNS and one verified TLS socket per host. It never sends HTTP requests or accesses a database. The repository is private, so standard runner time consumes the existing Actions allowance; do not assume public-repository free usage.
- `AICHIVE_COLLECTION_ENABLED=true`, `AICHIVE_COLLECTION_POLICY_APPROVED=true` and a reviewed 40-character `AICHIVE_COLLECTION_SHA` are required repository variables for collection. Missing/invalid values fail closed. An explicit manual read-only diagnostic is allowed while the enable flag is false/absent, so readiness can be verified before activation. Checkout is pinned to that SHA; later application commits do not silently change the live collector. Update the pin only after review and CI. The workflow definition itself follows main.
- The enable flag has no automatic expiry. Record an operator and intended operating period; if source permission is time-limited, provision matching credential expiry and stop the workflow at that boundary.
- Use only `AICHIVE_NOTICE_COLLECTOR_DATABASE_URL` in the collection step, with the existing `aichive_notice_collect_haksa` role in isolated AICHIVE. It already has eleven-source RLS, column-limited notice writes and one connection. Installation never receives the credential. NO postgres/service_role fallback, db:init, migration, runtime DDL or private user access.
- Identity, database/registry readiness, known active-source scope and health-schema readiness precede source requests. Paused/retired sources are skipped; no eligible source fails before fetching. Existing source URLs and adapters remain network authority.
- By default, the same eleven first-list URLs are allowed, at most three attempts per URL and 33 per batch. All modes use GET only and disallow redirects, detail and attachment requests. Existing pacing (CSE 10s, home.knu.ac.kr 5s, other hosts 2s) and Retry-After behavior remain. Shared `scrape` concurrency serializes all collector workflows. The workflow timeout is 15 minutes and partial failures produce a failing workflow.

## HTTP recovery and read-only schedule diagnosis

The scheduled runner uses a private HTTP dispatcher with a 20-second connection
timeout. Its 30-second network deadline starts after shared host pacing. Each
source has a three-minute deadline inside the existing ten-minute batch budget,
leaving time before the four-minute write lease expires. The dispatcher is
destroyed in a finally block; it never changes the global dispatcher or the
manual/web collector.

Sources sharing a registered hostname run serially. Independent host groups may
progress concurrently, each using one dispatcher connection and the existing
shared host reservations. A slow university host therefore cannot consume the
whole batch before an unrelated healthy host gets a turn. Final report rows
retain configured source order; request counts and host pacing are unchanged.

An exact list URL still gets at most three attempts. Transient scheduled failures
wait ten seconds and then thirty seconds before retrying. A valid Retry-After
takes precedence; a delay above sixty seconds ends that attempt as before.
Source/batch cancellation interrupts retry sleep. Deterministic scope, budget,
body, lease/state and TLS errors stop rather than consuming repeated requests.
Earlier parsed pages may still persist through the existing fenced partial-result
path; incomplete collection remains failed. This is bounded backoff inside the
existing source lifetime, not a whole-job rerun or a later replay of successful
sources.

Structured `[collector-http]` records contain only a registered source ID,
numeric page/offset/attempt, phase, fixed cause category, numeric HTTP status and
elapsed/request milliseconds. `[collector-source]` failures distinguish fetch,
parse/empty and persistence. URLs, tokens, exception messages, SQL, headers and
response bodies are never emitted. CONNECT_TIMEOUT is observed only when the
runtime cause supports that category; historical timings alone do not prove it.

`[collector-connect]` adds a fixed registered hostname, last connection phase
(`dns`, `tcp`, `tls`, or `ready`), safe cause code, elapsed time and completed
DNS/TCP/TLS durations. A timeout after DNS but before TCP is distinguished from
a timeout after TCP but before the HTTPS handshake. Records represent new
connections rather than HTTP requests; keep-alive requests need no new record.
Socket addresses, certificate details and foreign exception strings are omitted.
Observing these events does not change the resolver, TLS verification or budgets.
The explicit `network_only` probe emits the same phase categories separately as
`[collector-network-probe]`; a failed probe remains a failing diagnostic job.

Run `npm run notice:schedule-status` with an already authenticated GitHub CLI to
inspect the workflow and its latest 100 run records. It issues exactly two GETs,
never dispatches a workflow, and does not read collector credentials or contact a
database/source. It reports workflow activation state, latest scheduled
status/conclusion, generation gaps and absence of a scheduled run in three hours.
Manual dispatches are excluded because their diagnostic/live mode is unavailable
from this bounded response. Workflow success alone does not certify source
freshness or notice writes. Missing runs are distinct from failed runs; current
activation state does not establish historical enable/disable or deletion events.
This command is an operator diagnostic, not an independently scheduled alert.

After code review and exact-head CI, merge the change and deliberately update
`AICHIVE_COLLECTION_SHA` to the reviewed main revision while collection is
disabled. Run the existing read-only diagnostic, then restore the previous
activation setting and observe the next normal scheduled run without dispatching
a duplicate live batch. Record per-source safe causes and recovery, not only the
workflow conclusion. Rollback to the pre-Task121 executable must restore both
the previous workflow definition (9a4f68f) and prior pin (0a4b056) while disabled;
the old pin alone lacks the new due-check helper. Verify read-only readiness
before enabling. No schema, credential or data change is needed. Do not claim the historical missing schedules are
fixed by HTTP recovery. If confirmed operation still requires punctual execution,
review a separate scheduler/runner proposal before provisioning infrastructure.

## Success and delay semantics

`notice_private.collection_health` stores one current row per source. Begin records an attempt token/server time and `running`, retaining earlier success. Finish updates only the matching running token, after parsing and notice persistence. Failure preserves the previous success; stale/replayed completions fail. Process termination can leave `running`; it cannot fabricate success. A health write failure also fails the run. Timestamps are not inferred from `scraped_at` or `app_meta.last_refresh`.

The public bounded RPC returns source ID, status and attempt/finish/success timestamps only. It exposes no token, raw errors or private tables. Feed/source pages distinguish unknown, running, failed, paused and stale; last success at least three hours old is delayed. The status is calculated when the page renders; the GET refresh updates an already-open page. Missing RPC/migration renders an unavailable-status message while preserving the notice feed. No successful history is invented for the pre-existing 174 notices.

The first-page scope can miss notices after a long outage or unusually large posting bursts. Recovery/backfill requires a separately scoped operation. The UI delay indication is not a proactive notification service; workflow failures use GitHub's existing notification settings, and total scheduler silence needs operator inspection.

## Concrete activation sequence

1. Review the PR, exact-head CI, SQL permissions and isolated verification. Merge with human approval and confirm main CI. Record exact web/collector release SHAs and migration version `20261028064035_notice_collection_health` (the hosted migration identifier; the original CLI draft was `20261028055304`, with identical SQL).
2. With the schedule disabled (enable variable absent/false), inspect only AICHIVE migration ledger/collector role metadata. Apply this forward migration once after its existing predecessors. It changes no existing notice/account/subscription rows. Keep old SQL hashes intact. No test mutation against the hosted database.
3. Operator provisions a new strong password for the dedicated collector through hidden interactive input, enables LOGIN and stores the correctly encoded connection URL only in the Actions Secret. Exact target remains `aws-0-ap-northeast-2.pooler.supabase.com:5432/postgres`, user `aichive_notice_collect_haksa.hxxlyxcgkioadpqzdgnj`. Never paste the credential into chat/tool arguments/Git or web environment. Preserve all low-privilege flags, no memberships and connection limit one. The existing NOLOGIN/null-password role cannot run until provisioned.
4. Set the reviewed revision and source-permission variables only after checking ongoing permission for hourly operation. Do not infer indefinite permission from a previous one-off run. Keep legacy `.github/workflows/scrape.yml` disabled and remove any scheduled path using the old broad `DATABASE_URL`.
5. Keep `AICHIVE_COLLECTION_ENABLED=false` or absent and dispatch with `diagnostics_only=true`; it must show `HOURLY_READONLY_DIAGNOSTIC_READY`. This manual diagnostic is the sole enable-flag exception and fetches/writes nothing. Then set the enable flag true when ready for ongoing operation. **Enabling all gates also authorizes the next cron run.** A diagnostic does not establish successful source collection.
6. Observe the first scheduled run, or one explicitly chosen manual run with diagnostics false. Record exact pin, per-source success/failure counts, non-secret public freshness timestamps and website behavior. Do not trigger a duplicate live scrape just to generate evidence. Existing IDs/first_seen are preserved by the unchanged upsert.
7. Record ongoing operator ownership and GitHub notification settings. Confirm at least two distinct scheduled runs update success timestamps. A single run is initial acceptance, not long-term reliability.

## Stop and rollback

Set `AICHIVE_COLLECTION_ENABLED=false` and disable the new workflow. Check for an active run before revoking collector LOGIN/password; NOLOGIN alone does not terminate an existing session. End only collector sessions where necessary, then remove its Secret. Preserve notices and health history. Do not drop schemas, roles, data, migration ledger or grant broad replacement access. UI rollback can remove the new status panel without changing existing feeds. Correct schema defects with a later forward migration.

## Expanded list pages

[Task #101](../../harness/tasks/101-notice-pagination.md) adds an optional `AICHIVE_COLLECTION_PAGINATED_SOURCES` repository variable for the hourly job. An empty or missing variable retains first-page operation, as does the web refresh. The value is a comma-separated list of distinct registered source IDs. Review each source's permission, list routing and request budget for the wider scope before enabling it. A source served by the KNU CMS expands only when its own list exposes a validated numbered link for the next page.

With expansion authorized, pin the reviewed collector SHA and set the variable while the schedule is disabled. Follow the existing diagnostic-first sequence before resuming the schedule. The job requests up to ten distinct list pages per enabled source, with a batch budget of three attempts per allowed page. It stops at empty or repeated results and preserves stable IDs. When a later fetch fails, it saves previously parsed results if the write fence is still valid and records the attempt as failed. Clear the variable to return the next run to first pages. Historic notices already stored remain available.

## Adding future sources

The health table/RPC and source status UI use source IDs and can be reused for additional supported sources. Management metadata alone never creates a collector or authorizes outbound requests. For each new source, review source permission and first-page URL/pacing, register its repository config/adapter and DB collector/source metadata, extend the bounded URL/batch budget and the dedicated role's source-scoped RLS in a new forward migration (including `collection_health_writer`), and add fixture/permission/failure tests. Keep the original 11 source IDs unchanged. Review and verify the updated collector, then deliberately update `AICHIVE_COLLECTION_SHA`; the previous pin will not load newly added code by itself. Public health requests remain bounded to 50 source IDs per page.

Keep a new source paused until its matching collector revision, URL allowlist and DB permissions are deployed and the pin is updated; activate it last. Making an unknown source active while the old collector is pinned can fail the scope preflight for the entire run. Do not replace the allowlist with arbitrary management-supplied URLs to avoid that guard.

Release state and observed checks live in the task/evidence links above. This runbook is not evidence of credential provisioning, hosted migration, activation or successful scheduled execution.
