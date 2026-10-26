# First live academic notice

Issue [#48](https://github.com/lgm645/aichive/issues/48) prepares one bounded operation following #36. Preparation is not live collection success. Do not apply or dispatch anything below without the user's operations approval. Existing Auth E2E and 67 local journey groups remain valid historical evidence.

## Prepared execution path

The existing `knu-haksa` adapter parses one list page; no detail or attachment downloads. `scripts/collect-haksa.ts` verifies main/exact SHA/first workflow attempt, explicit policy approval, the fixed Session pooler URL and one-page source config. It checks the actual DB role, invokes the existing `executeDbCheck()` (`db:check` implementation), then invokes `executeScrape(['--source','knu-haksa'])` once. No scraper rewrite. Do not use `npm run scrape -- --source ...`: that script already supplies `--all`.

`.github/workflows/notice-haksa-once.yml` has only `workflow_dispatch`, read-only repository permission, an 8-minute job limit and concurrency group `scrape` shared with the old workflow. It installs dependencies without lifecycle scripts or DB credentials. The dedicated Secret is exposed only to the execution step. GitHub job reruns (`GITHUB_RUN_ATTEMPT > 1`) are rejected. A new dispatch still requires a human decision; this is not a distributed exactly-once system.

## Role and writes

Forward migration `20261026114145_notice_collect_haksa.sql` creates `aichive_notice_collect_haksa` as NOLOGIN, connection limit 1, no SUPERUSER/CREATEDB/CREATEROLE/INHERIT/REPLICATION/BYPASSRLS and no memberships. Four existing tables must already have RLS; only existing Probe policies are admitted. An existing same-named role fails rather than adopting unknown grants. The transaction is atomic and must not be replayed after a successful migration ledger entry.

| Resource | Allowed scope |
| --- | --- |
| `public.notices` SELECT | only `source_id='knu-haksa'`; table SELECT is necessary for existing `RETURNING xmax` |
| INSERT | 13 existing ingestion columns; nonempty external ID and canonical `source_id:external_id` |
| UPDATE | 11 existing content/date/observation columns; no id/source/external ID/first_seen_at changes |
| `public.app_meta` | SELECT key/value and UPDATE value only for `last_refresh` |
| `public.notice_sources` | source_id/state SELECT, only active knu-haksa |
| `notice_private.collectors` | source_id SELECT, only knu-haksa |

Seven RLS policies implement the row limits. No DELETE or access to accounts, profiles, subscriptions, student verification or Auth users is granted. The existing `repairFuturePublishedDates()` remains unchanged: its global UPDATE sees only knu-haksa under this role. Other-source rows remain invisible/unchanged. The Probe stays NOLOGIN/read-only and needs no new credentials. Existing migrations 001–044 and Probe migration are immutable.

## Unified approval bundle (all still NOT_RUN)

1. Review and merge the scoped PR; record the resulting main SHA and successful CI. Recheck `scrape.yml` is `disabled_manually`, no active scraper run, and no writer credential in the web environment.
2. **Policy reads before collection:** retrieve `https://www.knu.ac.kr/robots.txt` once and the school's public site-use/copyright policy, locating it via the public homepage footer if necessary. These school-site requests are withheld during preparation. Record retrieval time, relevant User-agent/path rules and reuse terms; no HTML archives or personal details in evidence. Limit policy inspection to robots plus at most three homepage/policy GETs; no retries or automatic redirects to unrelated hosts. If rules disallow `/wbbs/wbbs/bbs/btin/stdList.action`, require consent, impose a stricter rate, or are ambiguous/unavailable, STOP before provisioning/collection. Do not treat absence of robots restrictions as copyright permission. The current policy and legal reuse basis are NOT_VERIFIED.
3. Obtain aggregate/fingerprint baselines through the read-only management connection: two Auth users, two app accounts, eight subscriptions at the last observation; per-source notices and noncollector account/profile/student-verification/subscription data. Do not export actual rows/emails/IDs. Confirm both existing accounts still subscribe to knu-haksa. Apply only the new forward migration to `hxxlyxcgkioadpqzdgnj` using the migration ledger; never reapply Probe or earlier migrations.
4. Provision a strong new random password for this role only through the operator's trusted local PostgreSQL client (interactive `psql` `\password aichive_notice_collect_haksa`, hidden prompts; no command-line literal, file, chat, transcript or SQL history containing a password). Operator supplies the privileged connection locally. Enable LOGIN with an explicit expiry no later than 24 hours after approval. No role membership or broader grants. Stop on provisioning/pooler failure; do not fall back to postgres/service_role for scraping.
5. Register **only** `AICHIVE_NOTICE_COLLECTOR_DATABASE_URL` via the repository Settings → Secrets and variables → Actions form. The operator constructs the value locally, percent-encoding userinfo. Host: `aws-0-ap-northeast-2.pooler.supabase.com`; port 5432; database postgres; user `aichive_notice_collect_haksa.hxxlyxcgkioadpqzdgnj`. Do not send the value to chat or a tool argument, save `.env.local`, create the old `DATABASE_URL` Secret, or give it to the web app. Existing postgres client uses `ssl: require` and `prepare:false`; encryption is not evidence of separate server-certificate verification. Verify Secret name/scope, never value.
6. Dispatch the new manual workflow **once** on the approved main SHA, `policy_approved=true`, after the recorded policy review. Identity check and read-only readiness must pass before collection. The bounded fetch permits only GET of `https://www.knu.ac.kr/wbbs/wbbs/bbs/btin/stdList.action?menu_idx=42&pageIndex=1`, maximum three attempts including existing retries; redirects fail. No detail pages, attachments or other sources. Existing HTTP behavior: 30 seconds per attempt, up to two retries, 1.5/3 second backoff; Retry-After up to 60 seconds honored, longer values stop. If policy requires a stricter limit, STOP rather than overriding it. No second dispatch on failure.
7. Expected writes: new/updated knu-haksa notice rows, permitted date repairs within that source, `last_refresh` attempt time. A page is not a fixed row count. Upsert prevents duplicate IDs and preserves first_seen_at. Existing implementation may have partial committed rows or last_refresh changes on failure; preserve and report them, never delete/retry automatically.
8. Check the result and both feeds as described below; close all test sessions and local server. Revoke LOGIN, clear this role's password, terminate only any remaining backends for this role if required, and remove the temporary collector Secret. Preserve stored notices and all accounts/subscriptions. Keep automatic scraping disabled.

The operator's hidden password entry and Secret form are the only manual credential steps. No additional feature development is required by this path. Public-site permission or actual pooler compatibility can still stop execution.

This workspace has no native `psql`, but the cached `public.ecr.aws/supabase/postgres:17.11.0.004` image contains psql 17.11 (verified with `--network none`, `--version` only). After approval, the operator can open the following interactive client in their own terminal; `--entrypoint psql` does not start a database server, and `--pull=never` avoids downloading an image:

```powershell
docker run --rm --pull=never -it --env PSQL_HISTORY=/dev/null --entrypoint psql public.ecr.aws/supabase/postgres:17.11.0.004 "host=aws-0-ap-northeast-2.pooler.supabase.com port=5432 dbname=postgres user=postgres.hxxlyxcgkioadpqzdgnj sslmode=require" -W
```

Enter the operator password only at the hidden prompt. Confirm `current_database()`/`current_user` before the approved role setup. Use `\password aichive_notice_collect_haksa` to enter the new random password at hidden prompts, then `\q`. Never paste privileged or collector passwords into SQL text or this conversation. This client connection itself has NOT_RUN; its use is included in the operations approval, not the offline version check.

## Acceptance after the approved run

- Workflow exits 0 with one target, one success, zero failures; at least one real knu-haksa notice stored. Inspect redacted counts/IDs canonicality and uniqueness without raw full DB logs. Do not run a second live scrape merely to demonstrate deduplication (offline replay covers that).
- Check expected title/date/source/link against the approved list response; no full-text/attachment copying. Confirm other sources and account/profile/student-verification/subscription fingerprints unchanged. `last_refresh` is an attempt time, not proof of success.
- Run the web app with its existing anon Supabase configuration and **no collector credential**. Override process `DB_DRIVER=postgres` and `DATABASE_URL=''` to fail legacy refresh before external requests; do not edit `.env.local`. Verify a real stored notice title and source link in `/notices/all`, not merely HTTP 200. The user logs into one existing subscribed account locally if no session exists; verify the same source in `/notices` personal feed and existing subscriptions. Never change subscriptions to manufacture success; user credentials remain local. Then log out once and shut down the server/3100 port.
- The public `/api/refresh` currently lacks authorization and can invoke all sources. **Deployment blocker:** deny this route at the deployment boundary or implement separately approved operator authorization before public deployment. Not fixed by this workflow or by keeping the writer credential out of the app. Do not call it for this operation.
- Report PASS/FAIL/NOT_RUN for policy, role, readiness, collection, preservation, public feed, personal feed, session/server/credential cleanup. Offline and CI results cannot substitute for these live observations.

## Failure recovery checkpoint (2026-10-26 KST)

- First hosted dispatch: [run 40323816175](https://github.com/lgm645/aichive/actions/runs/40323816175), unsuccessful before any observed school-site request or notice insertion. The old script printed only `COLLECTOR_PREFLIGHT_OR_EXECUTION_FAILED`, so the failure stage is unproven.
- Role metadata in Hosted DB: `aichive_notice_collect_haksa` exists with LOGIN, connection limit 1, no elevated flags or memberships; seven source policies exist; notices remain zero. The GitHub Secret is present (masked in Actions logs), but its value has **not** been read or inferred.
- The manual workflow now defaults `diagnostics_only=true`. This validates the pinned revision, fixed target, role identity and existing read-only DB check **without installing additional database rights, accessing the school website, or modifying notices/last_refresh**. Do not treat diagnostic success as scraper success.
- Operator procedure: after review/CI and approved merge, manually dispatch the workflow on the new exact main SHA with `policy_approved=true` and `diagnostics_only=true`. Inspect only the fixed `COLLECTOR_<STAGE>_FAILED_<ALLOWLISTED_CODE>` or `COLLECTOR_READONLY_DIAGNOSTIC_READY` markers; raw upstream errors and credentials are intentionally suppressed.
- On `VALIDATION` failure, correct the private GitHub Secret via hidden local entry only; never transmit or print its value. On `IDENTITY` failure, diagnose pooler connectivity/auth/role without expanding privileges. On `DB_CHECK` failure, inspect the sanitized DB code and compare read grants. Do not dispatch actual collection until the read-only diagnostic passes.
- If diagnostic passes and source permission remains valid, choose `diagnostics_only=false` for **one** policy-approved, bounded `knu-haksa` list-page execution. Verify rows and public/personal feeds as originally specified. No automatic reruns.

## Recovery and rollback

On any failure, stop new attempts and preserve safe codes/counts. `NOLOGIN` does not end existing sessions: separately terminate only this collector's sessions when approved, clear its password and remove the temporary Secret. Retain notices and migration history. Do not use `DROP OWNED` or reset the database. Removing the role/policies is a separately reviewed forward change, not part of this first-run cleanup.

References: [Supabase roles](https://supabase.com/docs/guides/database/postgres/roles), [Session pooler](https://supabase.com/docs/guides/database/connecting-to-postgres), [GitHub Secret registration](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets).
