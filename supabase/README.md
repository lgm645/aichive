# Isolated Auth development and migration recovery

Only `migrations/*.sql` owns the new versioned Auth schema. `db/schema.sql`/`db:init` still own existing notices/app_meta bootstrap and are not migrated or refactored here. No migration executes during an HTTP request.

With an already available Docker runtime and Supabase CLI, use this repository's `config.toml` to start an **isolated local** stack:

```text
npx supabase start
npx supabase migration up --local
```

Confirm the target is local before every DB operation. Copy generated local URL/publishable configuration privately to `.env.local` according to `.env.example`; set APP_ORIGIN to the actual loopback application origin. Never commit local keys or use `notice_all` infrastructure. Local Auth requires email confirmation, supports a non-school email and captures confirmation/recovery emails in local Mailpit (configured port 54324). Register only the intended loopback confirmation callback. SDK clients use PKCE cookies.

Supabase's migration history records successful versions; retry skips applied versions. The initial migration wraps additive DDL in a transaction. A failed application rolls back; inspect failure before retry. Memory tests check initial SQL application, transaction behavior, ownership/privileged-field denial and notice preservation, not the real CLI history or live Auth.

The migration fixes Unicode 16 L/N character ranges generated with pinned Node 24.11.1. PostgreSQL POSIX alnum excludes some approved numeric characters; a fixed escaped class prevents that narrowing. App and DB apply NFKC and normalized code-point length. The DB alone derives the unique comparison key; no client key/pre-check is authoritative.

If stack prerequisites are absent, record actual Auth/mail/PostgREST/CLI verification as BLOCKED and continue code/memory tests. Do not substitute production. No local-stack startup result is implied by these commands.

## Recovery and cleanup boundaries

There is no destructive down SQL. For an incompatible rollout disable the new Auth routes, preserve tables/data and use a reviewed forward migration or an approved isolated backup/restore. Existing notice collection/feed code and schema remain intact. Do not reset a populated stack merely to make tests pass.

Withdrawal sets application lifecycle first, protecting all ordinary server/RLS access independently of JWT expiry. Provider global sign-out is attempted; private cleanup jobs remain retryable. The narrow privileged cleanup coordinator may delete a provider identity and finish cleanup, but a failure cannot delete `account_id`. The FK is SET NULL, not CASCADE. Completion refuses to unlink a still-existing provider identity. Nickname release additionally requires established `none` attribution; `retained` keeps its reservation, and `unknown` stays pending. Establishing archive truth is a future trusted integration, not a user API or Q&A implementation.

General profile CRUD has no administration credential. The optional server-only cleanup credential is confined to the cleanup adapter; no worker is automatically started or deployed. No raw proof, password, email or full student number is stored in public profile output.
