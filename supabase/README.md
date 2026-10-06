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

## Explicit real local integration suite

After the isolated stack exists and all migrations are applied, privately provision the loopback URL/publishable key, APP_ORIGIN, SUPABASE_SECRET_KEY and AUTH_TEST_DATABASE_URL. The test DB must be localhost/127.0.0.1:54322/postgres; API port 54321 and Mailpit 54324 match this repository. Set AUTH_INTEGRATION_LOCAL=1 explicitly, then run npm run test:auth:integration. Missing opt-in/configuration returns BLOCKED with exit 2 before connecting. Remote/production targets are refused. Never copy hosted keys or notice_all connection strings.

The suite creates only random synthetic example.invalid identities, reads local captured mail, exercises actual SDK PKCE/recovery/session and PostgREST/non-owner DB denials, and races independent HTTP nickname operations. It removes only its generated fixtures without resetting/dropping the stack. Sensitive provider/mail/SQL diagnostics are suppressed. It is intentionally excluded from npm test and ordinary CI. It does not establish browser UI or real CLI migration recovery; those need separate observed checks. A stopped run may leave only its synthetic fixtures for manual isolated cleanup.

Local email minimum frequency is 1s for synthetic tests; provider endpoint limits remain enabled. Hosted rate-limit settings are never modified here. Identity forms require the same browser for PKCE email callbacks. Review [Supabase configuration](https://supabase.com/docs/guides/local-development/cli/config), [SSR/session guidance](https://supabase.com/docs/guides/auth/server-side/nextjs), and [Mailpit integration](https://mailpit.axllent.org/docs/integration/). Actual integration is not inferred from this runnable suite's existence.
