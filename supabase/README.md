# Isolated Auth development and migration recovery

Only `migrations/*.sql` owns the new versioned Auth schema. `db/schema.sql`/`db:init` still own existing notices/app_meta bootstrap and are not migrated or refactored here. No migration executes during an HTTP request.

With an already available Docker runtime and Supabase CLI, use this repository's `config.toml` to start an **isolated local** stack:

```text
npm test
npx supabase start
npx supabase migration up --local
npx supabase migration up --local
```

Confirm the target is local before every DB operation. Copy generated local URL/publishable configuration privately to `.env.local` according to `.env.example`; set APP_ORIGIN to the actual loopback application origin. Never commit local keys or use `notice_all` infrastructure. Local Auth requires email confirmation, supports a non-school email and captures confirmation/recovery emails in local Mailpit (configured port 54324). Register only the intended loopback confirmation callback. SDK clients use PKCE cookies.

Run the checksum tests before applying SQL: tests/auth/migration-hashes.json pins normalized file hashes and rejects edits to reviewed migrations. This is a test guard, not another runtime migration ledger. Add reviewed forward SQL instead of changing an applied version. Supabase's migration history records successful versions; the second up command should skip them. Each migration wraps additive DDL in a transaction. A failed application rolls back; inspect failure before retry. Memory tests check initial application, injected failure/retry, raw-repeat refusal, backup/restore, non-owner denial and unchanged notice data, not real CLI tracking or live Auth. Record actual CLI exit/output before claiming apply/retry PASS.

The migration fixes Unicode 16 L/N character ranges generated with pinned Node 24.11.1. PostgreSQL POSIX alnum excludes some approved numeric characters; a fixed escaped class prevents that narrowing. App and DB apply NFKC and normalized code-point length. The DB alone derives keys using NFKC, Unicode 16 full default case-folding and NFKC again; final sigma/sharp-s collisions are tested. Mapping version/source checksum are in forward migration 005. It preserves UNIQUE and aborts atomically if pre-existing names collide under the corrected comparison, requiring reviewed resolution rather than silently renaming/deleting users. No client key/pre-check is authoritative.

If stack prerequisites are absent, record actual Auth/mail/PostgREST/CLI verification as BLOCKED and continue code/memory tests. Do not substitute production. No local-stack startup result is implied by these commands.

## Recovery and cleanup boundaries

There is no destructive down SQL. For an incompatible rollout disable the new Auth routes, preserve tables/data and use a reviewed forward migration or an approved isolated backup/restore. Existing notice collection/feed code and schema remain intact. Do not reset a populated stack merely to make tests pass.

Withdrawal sets application lifecycle first, protecting all ordinary server/RLS access independently of JWT expiry. Provider global sign-out is attempted; private cleanup jobs remain retryable. The narrow privileged cleanup coordinator may delete a provider identity and finish cleanup, but a failure cannot delete `account_id`. The FK is SET NULL, not CASCADE. Completion refuses to unlink a still-existing provider identity. Nickname release additionally requires established `none` attribution; `retained` keeps its reservation, and `unknown` stays pending. Establishing archive truth is a future trusted integration, not a user API or Q&A implementation.

General profile CRUD has no administration credential. The optional server-only cleanup credential is confined to the cleanup adapter; no worker is automatically started or deployed. No raw proof, password, email or full student number is stored in public profile output.

Forward migration 006 makes pending_account_cleanups a **mutating claim** RPC. It prioritizes never-attempted then least-recently attempted jobs, records selection even on failure/unknown attribution, and uses FOR UPDATE SKIP LOCKED with a five-minute worker lease. Other workers skip active claims; crashed/slow claims become eligible after expiry. Delivery is at-least-once, so an expired worker can overlap a retry: provider deletion tolerates user_not_found and completion locks the stable account and is idempotent. The lease is scheduling metadata, never an attribution/retention deadline or permission to release a name. An operator should bound worker duration and wait for eligibility when a batch is empty. Fair selection prevents the oldest unknown jobs from hiding later jobs; it does not guarantee throughput under an endlessly growing queue. Real multi-connection contention remains a live check. See [PostgreSQL locking documentation](https://www.postgresql.org/docs/17/sql-select.html#SQL-FOR-UPDATE-SHARE).

## Explicit real local integration suite

After the isolated stack exists and all migrations are applied, privately provision the loopback URL/publishable key, APP_ORIGIN, SUPABASE_SECRET_KEY and AUTH_TEST_DATABASE_URL. The test DB must be localhost/127.0.0.1:54322/postgres; API port 54321 and Mailpit 54324 match this repository. Set AUTH_INTEGRATION_LOCAL=1 explicitly, then run npm run test:auth:integration. Missing opt-in/configuration returns BLOCKED with exit 2 before connecting. Remote/production targets are refused. Never copy hosted keys or notice_all connection strings.

The suite creates only random synthetic example.invalid identities, reads local captured mail, exercises actual SDK PKCE/recovery/session and PostgREST/non-owner DB denials, and races independent HTTP nickname operations. Recovery checks reject a reused provider callback, age only the generated account's DB grant to verify expiry, reject grant reuse, then confirm a fresh email and update the password. This checks app grant expiry; it does not claim provider email expiry from a simulated timestamp. It removes only its generated fixtures without resetting/dropping the stack. Sensitive provider/mail/SQL diagnostics are suppressed. It is intentionally excluded from npm test and ordinary CI. A stopped run may leave only its synthetic fixtures for manual isolated cleanup.

Local email minimum frequency is 1s for synthetic tests; provider endpoint limits remain enabled. Hosted rate-limit settings are never modified here. Identity forms require the same browser for PKCE email callbacks. Review [Supabase configuration](https://supabase.com/docs/guides/local-development/cli/config), [SSR/session guidance](https://supabase.com/docs/guides/auth/server-side/nextjs), and [Mailpit integration](https://mailpit.axllent.org/docs/integration/). Actual integration is not inferred from this runnable suite's existence.

## Review-fix live validation runbook

Prerequisites: an available Docker Desktop/compatible container runtime, an installed Supabase CLI on PATH, and PostgreSQL 17 client tools pg_dump/pg_restore on PATH for the recovery runner. This executor never installs system virtualization. Use a dedicated synthetic AICHIVE local stack configured by this repository; confirm no production/notice_all project or data is involved. Check Node against .node-version. Verify CLI/runtime versions and start/status first; retain concise redacted exit/results, never full status output containing keys. Run npm test before applying reviewed SQL, then migration up --local twice and record the actual successful versions. Starting Supabase may already apply versions; do not mistake skipped versions for a newly observed upgrade.

Privately set the following process variables for the integration commands (a committed example has placeholders only):

| Variable | Required isolated value/class |
| --- | --- |
| AUTH_INTEGRATION_LOCAL | 1, explicit local opt-in |
| NEXT_PUBLIC_SUPABASE_URL | Local API HTTP origin, port 54321 |
| NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY | Local generated publishable/anon key |
| SUPABASE_SECRET_KEY | Local generated secret/service_role key, server/test process only |
| AUTH_TEST_DATABASE_URL | Local PostgreSQL port 54322, database postgres, privileged test/migration role |
| APP_ORIGIN | http://localhost:3000, matching local config/Next origin |
| AUTH_TEST_MAIL_URL | Local Mailpit HTTP origin, port 54324 |

The runners do not load .env.local automatically. Next needs the same public Auth/origin variables privately configured; use DB_DRIVER=pglite, PGLITE_DATA=memory:// and unset DATABASE_URL for its unrelated notice DB. Only AUTH_TEST_DATABASE_URL targets the isolated PostgreSQL. Keep administrative credentials out of the browser. Use the same localhost origin consistently for forms and callbacks. The allowlist must accept /auth/confirm and its recovery query parameters; verify this through actual captured mail. If the installed provider rejects a recovery query under the exact callback rule, configure only the intended local callback/query match in the isolated config and record/review that technical fix before proceeding.

Run separately and record each result; all three refuse missing/remote configuration before connection:

```text
npm run test:auth:migrations
npm run test:auth:integration
```

The migration runner additionally requires CREATE DATABASE on this local test cluster. It creates two randomly named aichive_issue9_* scratch databases, bootstraps synthetic auth.users/uid and the unchanged notice baseline, inserts a meaningful notice **before** migration/backup, and runs the real CLI against copied canonical files. A deliberately failing copy of 006 exists only in a generated temp directory; the repository SQL is never edited. It asserts failed-version rollback, corrected retry, repeat-apply tracking, and pg_dump/pg_restore followed by forward recovery with full notice/stable account/nickname/RLS preservation. Two real PostgreSQL connections then race fair claims. Finally it drops only its generated scratch databases and removes only its generated temporary directory. This validates real CLI/PostgreSQL recovery, not provider behavior under the synthetic scratch auth schema; the provider runner separately verifies all canonical versions in the full local Supabase stack. It never resets or restores over the populated stack. An interrupted run can leave its generated scratch DBs/temp directory; inspect the exact generated names before any manual cleanup.

For actual HTTP/SSR/proxy verification, start the configured local app in another terminal with safe notice DB settings:

```text
npm run dev -- --hostname localhost --port 3000
npm run test:auth:http
```

The HTTP runner creates two synthetic confirmed provider users, posts real login/profile/logout/withdrawal forms to Next, follows response cookies across independent cookie jars, and reads actual SSR pages. It expires only the cached session timestamp while retaining genuine provider tokens, then asserts actual proxy refresh-token rotation, response Set-Cookie propagation and private/no-store headers. It rejects a forged owner field and denies stale cookies after withdrawal. This is actual HTTP/SSR verification with a cookie jar, **not browser-engine evidence**. Stop the app before ordinary builds.

Complete the browser checklist with two separate clean browser contexts and synthetic example.invalid addresses, using local Mailpit only. Do not record passwords, tokens, email URLs, cookie values or private keys in screenshots/evidence:

1. In context A sign up through /signup; open its captured confirmation link in that same context. Observe required nickname onboarding, member-unverified state, SSR profile after reload, and callback replay denial. A malformed callback must fail safely without private data or an external redirect.
2. Log out; verify a reload loses private profile access. Log in with the confirmed credentials and save a nickname. Context B must not receive A's profile/cookies or mutate A's identity/privileges; the real runner separately checks DB grants and concurrent nickname conflict.
3. Request recovery via /forgot-password; open the latest local mail in the same context, reset, and verify old password rejection/new password login. Reusing the callback or recovery form must fail. For expiry, wait the app's 15-minute recovery-cookie/grant window, then submit and observe denial. Separately leave a fresh provider email unopened beyond the actual configured email OTP expiry, then open it and observe safe denial; record that expiry and observed time. Do not label provider expiry PASS from DB-grant aging.
4. With an older tab/session in context A, withdraw in another A tab. Private SSR reads and profile mutations from the stale tab must fail immediately; context B stays independent. Repeat the withdrawal/retry checks through the isolated suite and record provider failure/attribution cases separately.
5. Preserve a concise result per case, tested full Git SHA, target class, actual runtime/CLI versions and exit code (or manual observation). Every omitted case remains NOT_RUN/BLOCKED. Re-run final-head ordinary CI independently; it proves none of the live cases above.

A hosted development project is not a fallback for these loopback-only runners. Using one requires a separately confirmed AICHIVE development-only project, its publishable key, server-only admin secret, isolated DB/test role, test inbox/SMTP and exact development callback allowlist, plus an explicitly reviewed target-guard adaptation. Never provide secrets in chat or substitute production credentials. Until a safe target exists, live provider/email/browser/PostgREST/RLS/concurrency/CLI recovery remain BLOCKED.
