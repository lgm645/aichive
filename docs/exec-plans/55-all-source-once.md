# ExecPlan #55 — one-time collection of eleven registered sources

## Purpose and invariants
Implement [Task #55](../../harness/tasks/55-all-source-once.md). Isolated AICHIVE project only. Preserve existing notice IDs and first_seen_at, user/private data, and existing main app and scheduled workflow state.

## Verified start
- main 350c04ed2f8842c12b7066cb1d261c09cd9da5f5; successful one-page knu-haksa operation #40356320386 with 14 inserts and visible public web page.
- Hosted: 11 active notice_sources and 11 collector attestations, 14 notices, 2 Auth users and 8 subscriptions. Temporary aichive_notice_collect_haksa role LOGIN until 2026-10-27T12:31:32Z, connlimit 1, not bypassrls.
- Its seven existing RLS policies permit only knu-haksa; no batch run can write other sources. Existing scrape.yml remains disabled_manually in GitHub.
- Source registry supports 11 sites with five existing adapters and default page one. Some home.knu.ac.kr /HOME routes are robots-disallowed; user asserts explicit site permission, but no bypass of a technical/access refusal is allowed.

## Design
1. Add an immutable forward migration that fails closed if the expected existing role and policies diverge. Add only five permissive, source-ID-bounded RLS policies for ten other registered sources. Preserve the original seven; no grants to web roles, no DELETE, no mutation of IDs/first_seen_at/other source row selectors.
2. Add a separate manual batch entrypoint. Reuse the existing validateOperation for exact main/head/run-attempt/policy/DB target and check the original role identity. Verify all eleven source IDs/platforms/list URLs match a code-pinned snapshot. Derive exactly one page URL per source (list-only). Permit GET only, disable redirects, cap requests at three per URL, throttle by hostname including cse >=10s, keep batch sequential.
3. Add separate workflow_dispatch with diagnostics_only default true and source-policy flag false, no schedule. Perform npm ci without secrets, then identity, DB and optional collection with only existing temporary collector Secret. Bound runner to 15 min; concurrency group scrape.
4. Add no-network tests for SQL RLS negatives and operation validation/URL constraints/diagnostic mode; update hash manifest and CI verification.
5. Independent review and CI before deployment; compare exact PR head/main. Then apply Reviewed migration to Hosted separately and re-check RLS and user data baseline.
6. Dispatch **one** intentional batch, inspect per-source statuses. Record blocked/malformed sites as failures, not silently successful. Verify public /notices/all and subscription feed with available account; no blind retries. Finally disable LOGIN and delete temporary collector Secret.

## Alternatives and rejected shortcuts
- Do not use original schedule-capable scrape.yml, web DATABASE_URL or service_role; such credentials would expand the write attack surface.
- Do not trigger existing haksa-only workflow to run --all, as its HTTP and RLS contracts intentionally deny it.
- Do not direct-INSERT parsed HTML via privileged SQL or pretend hosted writes are verified based on fixture tests.

## Recovery
- RLS migration is additive. Rollback, if explicitly needed, drops precisely the five aichive_batch_ policies on their respective tables, without disturbing prior seven or notices.
- Partial collection is durable and idempotent by source/external ID; no automatic retries or second dispatch. Operator must compare DB before/after and decide per failed source.
- If no exact-head CI, live permission uncertainties or DB role drift, keep PR Draft, do not change Hosted; report blockers and STOP.

## Approval and status
- User explicitly requested eleven-source storage/display and attested permission on 2026-10-27 KST. This authorizes task-scoped development and source requests but does not authorize unrelated roles, service-wide collection automation, admin privileges, or notice_all changes.
- Current status: planned; verification NOT_RUN.
