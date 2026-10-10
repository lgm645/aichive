# Isolated Auth development and migration recovery

Only `migrations/*.sql` owns the new versioned Auth schema. `db/schema.sql`/`db:init` still own existing notices/app_meta bootstrap and are not migrated or refactored here. No migration executes during an HTTP request.

The repository pins Supabase CLI 2.120.0 as a devDependency. Run npm ci, then use npx --no-install (no global CLI or hosted project login/link). With a healthy Docker runtime, use this repository's config.toml to start an **isolated local** stack:

```text
npm test
npx --no-install supabase start --exclude realtime,imgproxy,postgres-meta,studio,edge-runtime,logflare,vector,supavisor
npx --no-install supabase migration up --local
npx --no-install supabase migration up --local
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

Prerequisites: an available Linux Docker Desktop/compatible container runtime and npm ci for the project-pinned Supabase CLI. The recovery runner uses pg_dump/pg_restore inside this project's PostgreSQL container, so no global CLI or host PostgreSQL client installation is required. This executor never installs system virtualization. Use a dedicated synthetic AICHIVE local stack configured by this repository; confirm no production/notice_all project or data is involved. Check Node against .node-version. Verify CLI/runtime versions and start/status first; retain concise redacted exit/results, never full status output containing keys. Run npm test before applying reviewed SQL, then migration up --local twice and record the actual successful versions. Starting Supabase may already apply versions; do not mistake skipped versions for a newly observed upgrade.

Privately set the following process variables for the integration commands (a committed example has placeholders only):

| Variable | Required isolated value/class |
| --- | --- |
| AUTH_INTEGRATION_LOCAL | 1, explicit local opt-in |
| NEXT_PUBLIC_SUPABASE_URL | Local API HTTP origin, port 54321 |
| NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY | Local generated publishable/anon key |
| SUPABASE_SECRET_KEY | Local generated secret/service_role key, server/test process only |
| AUTH_TEST_DATABASE_URL | Local PostgreSQL port 54322, database postgres, privileged test/migration role |
| APP_ORIGIN | http://localhost:3100, matching local config/Next origin |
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
npm run build
npm run test:auth:local -- serve
# In another terminal:
npm run test:auth:local -- http
```

The HTTP runner creates two synthetic confirmed provider users, posts real login/profile/logout/withdrawal forms to Next, follows response cookies across independent cookie jars, and reads actual SSR pages. It expires only the cached session timestamp while retaining genuine provider tokens, then asserts actual proxy refresh-token rotation, response Set-Cookie propagation and private/no-store headers. It rejects a forged owner field and denies stale cookies after withdrawal. This is actual HTTP/SSR verification with a cookie jar, **not browser-engine evidence**. The local serve mode runs the production build: Next dev overrides cache headers and generates AGENTS.md. Use the production server for cache/SSR evidence and stop it before rebuilding.

Complete the browser checklist with two separate clean browser contexts and synthetic example.invalid addresses, using local Mailpit only. Do not record passwords, tokens, email URLs, cookie values or private keys in screenshots/evidence:

1. In context A sign up through /signup; open its captured confirmation link in that same context. Observe required nickname onboarding, member-unverified state, SSR profile after reload, and callback replay denial. A malformed callback must fail safely without private data or an external redirect.
2. Log out; verify a reload loses private profile access. Log in with the confirmed credentials and save a nickname. Context B must not receive A's profile/cookies or mutate A's identity/privileges; the real runner separately checks DB grants and concurrent nickname conflict.
3. Request recovery via /forgot-password; open the latest local mail in the same context, reset, and verify old password rejection/new password login. Reusing the callback or recovery form must fail. For expiry, wait the app's 15-minute recovery-cookie/grant window, then submit and observe denial. Separately leave a fresh provider email unopened beyond the actual configured email OTP expiry, then open it and observe safe denial; record that expiry and observed time. Do not label provider expiry PASS from DB-grant aging.
4. With an older tab/session in context A, withdraw in another A tab. Private SSR reads and profile mutations from the stale tab must fail immediately; context B stays independent. Repeat the withdrawal/retry checks through the isolated suite and record provider failure/attribution cases separately.
5. Preserve a concise result per case, tested full Git SHA, target class, actual runtime/CLI versions and exit code (or manual observation). Every omitted case remains NOT_RUN/BLOCKED. Re-run final-head ordinary CI independently; it proves none of the live cases above.

A hosted development project is not a fallback for these loopback-only runners. Using one requires a separately confirmed AICHIVE development-only project, its publishable key, server-only admin secret, isolated DB/test role, test inbox/SMTP and exact development callback allowlist, plus an explicitly reviewed target-guard adaptation. Never provide secrets in chat or substitute production credentials. Until a safe target exists, live provider/email/browser/PostgREST/RLS/concurrency/CLI recovery remain BLOCKED.

## Repository-local execution (MAJOR-2)

Run npm ci --no-audit --no-fund and confirm npx --no-install supabase --version is 2.120.0. If Docker Desktop was installed after the current shell started, use its confirmed executable directory in this process PATH; do not change system settings. The wrapper also checks the standard machine/user Docker executable locations and requires a healthy Linux daemon. The verification-enabled local stack runs PostgreSQL, Auth, PostgREST, gateway, Mailpit and private Storage. Excluded optional services are not needed for this slice's acceptance.

Port 3000 can be reserved by Docker/WSL on Windows; this repository's isolated config and wrapper use http://localhost:3100 consistently. Callback allowlist includes exact /auth/confirm and /auth/confirm?intent=recovery. Local email OTP expiry is 60 seconds for observed synthetic expiry testing; the app's recovery grant/cookie still lasts 15 minutes. These are isolated test settings, not a hosted Auth policy change.

The wrapper loads only this repository's generated local status JSON into child-process memory and enforces the loopback target guard before connections. It never writes an env file or prints generated secrets. API 54321, DB 54322/postgres and Mailpit 54324 remain fixed. The explicit local command is opt-in; direct scripts still require privately provisioned variables listed above.

```text
npm run test:auth:local -- provider
npm run test:auth:local -- migrations
# Build using the workflow's safe memory DB settings first:
npm run test:auth:local -- serve
# Separate terminal, while the production build is running:
npm run test:auth:local -- http
npm run test:auth:local -- browser
```

The browser runner uses a pre-existing Edge/Chromium executable (or AUTH_TEST_BROWSER_EXECUTABLE), a generated temporary profile, and independent contexts through the browser's built-in test protocol. No personal browser profile, tracing, screenshot, browser download or extra package is used. It exercises real DOM forms, same-context confirmation/recovery mail, SSR reload, callback replay/malformed redirects, logout/login, independent users, forced fixture-cookie expiry, password reset/old-new password behavior, actual elapsed provider email expiry (at least 62 seconds with observed 60-second local config), and withdrawal using a copied stale-cookie context. Forced cookie expiry and aged DB grants test the mechanisms; neither claims an elapsed 15-minute app expiry interval. Only fixture identities/rows and the generated browser profile are cleaned up. A stopped run may leave synthetic artifacts; inspect exact generated names before manual cleanup.

The actual PostgreSQL migration runner also holds a row lock in one connection while another claims within a two-second statement timeout, verifies SKIP LOCKED, and verifies subsequent eligibility. Pending unknown jobs do not hide later jobs; lease expiry and idempotent retained-reservation completion preserve stable identity. pg_dump streams a custom archive into the generated temp directory and pg_restore streams it into a separate generated scratch DB; the built-in empty public schema must remain present. Never restore over this populated stack.

On hosts running Docker and PGlite together, set TEST_CONCURRENCY=1 for npm test if memory is constrained. Every discovered test still executes; the default/CI behavior remains unchanged. Record an OOM attempt separately from the successful bounded-worker run. After checks, stop only the owned Next process and use npx --no-install supabase stop to preserve the isolated stack's data; do not use --no-backup/reset.

## Pinned nickname canonicalization (007)

Unicode semantics are pinned to complete Unicode 16 data and UAX15 revision56; [generation/provenance](../tests/auth/unicode/README.md) documents deterministic offline artifacts. Node/PostgreSQL builtin NFKC is only a test oracle for the old drift, never the new authority. Run npm run test:auth:local -- normalization on the guarded stack. This creates a generated scratch DB, proves CLI 007 collision rollback with active/reserved legacy rows, tears down that entire fixture DB without resolving collisions, then applies/repeats canonical 007 on the dedicated local project. A real populated conflict causes safe abort and requires separate human data review; do not delete/rename existing owners. The runner compares broad accepted compatibility/conformance inputs against actual DB display/key and executes every input through authenticated-role mutation, then checks genuine direct JWT bypass denial, independent concurrent claims, losing previous name, reservation and stale RLS denial. Re-run provider/http/browser and migration suites as applicable, then full ordinary safe verification. Normal profile operations still use user JWT/RLS; no key parameter, extra client write grant or service/admin profile CRUD.

## Member Verification (Issue #11)

008-013 add private applications, proof references, minimal audit, user/reviewer RPCs and maintenance. The private verification-proofs bucket is reproducible in 010; 013 preserves already-due terminal deadlines. Existing 001-007 are unchanged. Reviewer capability is verification_reviewer; admin alone does not authorize proof or decisions. Test fixtures explicitly assign capability, never editable Auth metadata.

Technical defaults (not new product policy): JPEG/PNG/PDF, 10 MiB, ten-minute upload slot, 60-second signed access, 100-job batch, five-minute lease, bounded exponential retry (one minute to one hour). Constants live in src/platform/auth/verification-config.ts; bucket/DB limits change only through a forward migration. Authenticated Storage SELECT/signing is denied, even for reviewer users; the server verifies current identity/capability/application and mints a fixed-duration link. No signed URL or raw proof text is persisted. Client previews precede storage. Images retain the complete iframe sandbox. Allowed PDFs open the browser-native viewer in a noopener/noreferrer tab through the protected app route, which rechecks current identity/capability/application immediately before signing and redirects with private/no-store/no-referrer/nosniff headers. Detail HTML contains only that stable route, never a signed URL. Pre-submit PDF preview uses a local blob URL that is revoked on file change/unmount. Active HTML/SVG MIME types are rejected.

Operator command, with separately provisioned AICHIVE-only Supabase configuration/secret in process environment:

```text
npm run verification:maintenance
```

The worker independently expires pending applications, claims due proof deletions, removes through Storage API, fences acknowledgements and unlinks withdrawn audit/history. Output contains counts only. An absent object is safe success; timeouts retry. Unknown/failed old work does not hide new eligible work. Failed deletes can retain an unlinked random object job after withdrawn history reaches 90 days; stable archive/nickname identity is preserved. Withdrawal changes pending applications to applicant-cancelled with withdrawal reason, an immediate deletion target, and no later approval. Approved/rejected deadlines remain untouched. Revocation is reviewer-only and leaves lifecycle/restrictions/archive untouched. Human Issue #11 choice denies revoked reapplication in MVP.

Operational scheduling is a separate, undeployed step: run every minute and immediately drain another batch when any expired/claimed/purged count is 100. Monitor worker failures and overdue deletion/history backlog; restore service promptly rather than treating an outage as extended retention. Pending proof access and approval are denied at the 30-day deadline even before the next worker invocation. Decisions schedule deletion within seven days, cancellation/pending withdrawal as soon as the worker runs. Schedule continuously, independently of UI visits. This implementation does not configure or access production. Hosted scheduling/configuration requires its own operational authorization.

Use the existing loopback guard and repository-generated local status values in memory for actual integration. Storage must be enabled: the start command above no longer excludes storage-api. Do not reset/restore the populated local stack. Scratch migration suites bootstrap synthetic Storage metadata solely for SQL recovery; that fixture is not Storage service evidence. Actual Storage/RLS/signed access must be observed through the separate verification integration suite.

After safe `npm run build`, start `npm run test:auth:local -- serve` in one terminal and run `npm run test:verification:local` in another. The verification runner loads only this local project's generated credentials into memory, creates synthetic users/proofs, verifies real Storage and concurrent decisions/cleanup, waits for signed access expiry, then removes its own fixtures. Run `npm run test:auth:local -- browser` for real browser preview/submission/reviewer viewing/approve/revoke and the existing Auth regression; run `npm run test:auth:local -- http` for existing HTTP security regressions. Stop the owned test server before rebuilding. These commands never provision hosted credentials or run scraping.

Run `npm run test:auth:local -- proof-browser` for the PDF-review regression and PNG/JPEG browser matrix. It creates synthetic local Auth/Storage fixtures and disposable Edge/Chromium contexts, checks the native PDF viewer's actual one-page load (not merely HTTP 200), local PDF preview, full-sandbox image decode, current-capability removal, denied identities/manipulated identifiers, real signed expiry, deleted proof and invalid upload bytes/MIME/size. It fails on the reviewed complete-sandbox PDF behavior. Run this separately from the verification maintenance integration suite because that suite claims globally due jobs in the dedicated stack. Neither runner changes Storage policies, resets the stack or keeps generated secrets.

## Q&A Knowledge Archive (Issue #13)

014-017 add a public create/read archive without modifying 001-013 or notice storage. Apply with the pinned CLI migration ledger, then repeat and compare the ledger; never reset the populated local project. Questions require a category. Multiple/self answers are allowed; official answers require a PNG/JPEG image and source description, experience answers require a period. Client roles have no raw Q&A table grants and no edit/delete RPC. This slice defers editing/revisions and deletion UX to their own policy/implementation contract.

Public RPCs expose explicit content DTOs, creation-time nickname/cohort, current withdrawn marker and request-derived ownership boolean. Stable author account FKs are RESTRICT. Publication establishes retained archive attribution and reserves every published nickname using Auth's pinned comparison key; nickname changes, verification revoke, withdrawal and provider unlink never rewrite or cascade-delete content. Normal content writes use the caller JWT and current confirmed/active/verified/unrestricted identity, including direct RPC calls. Admin capability alone never authorizes writing.

The private `qna-evidence` bucket is separate from verification proofs. Only an attached official answer makes its random PNG/JPEG asset publicly readable. The server-only adapter uploads a DB-authorized random slot with no overwrite; clients cannot upload/overwrite/delete directly. Size is capped at 5 MiB and slots expire after ten minutes. After current writer authorization and cheap MIME/magic/size checks, the Node service uses the existing locked sharp decoder to verify actual PNG/JPEG format and fully materialize the pixels before creating any slot/upload. Fixed safety bounds are 16 million pixels, 8,192 pixels per dimension, four channels, single-page input, three-second native processing timeout and strict warning/truncation failure. Raster output is bounded to 8-bit channels and discarded; accepted original bytes are uploaded unchanged. Only in-memory uploaded bytes reach the decoder, never a path/URL or caller-supplied options. Failures return a safe valid-image message without native error details. Failed publication attempts abandon/remove only unpublished slots; a process crash or failed compensation can leave a private unlinked object. No orphan cleanup scheduler is installed in this slice; any later cleanup must lock/confirm unpublished state and preserve attached evidence. This remains a non-blocking operational follow-up, not resolved by image validation.

Technical defaults in protected `qna_private.settings`: title 160 Unicode code points, body 12,000, and a 60-second window allowing three questions, ten answers and five image slots per account. Authorized operators can change settings within schema bounds through a separately authorized migration/administrative operation. The app reads current limits; clients cannot change them. PostgreSQL simple-token GIN search matches title/body with AND word prefixes, including normalized Korean whitespace-delimited words. It does not implement Korean morphology or arbitrary substring search. List/answer pages use 20 rows, timestamp plus UUID ordering, a bounded page number, and no network query per question for answer counts.

After a safe production build, start `npm run test:auth:local -- serve`, then run these guarded suites sequentially:

```text
npm run test:qna:provider
npm run test:qna:http
npm run test:qna:browser
npm run test:auth:local -- migrations
npm run test:auth:local -- provider
npm run test:auth:local -- http
npm run test:verification:local
npm run test:auth:local -- browser
```

Q&A runners obtain only this repository's loopback stack values in memory, create random synthetic accounts/content/evidence and remove only their own fixtures. The production browser suite uses installed Edge/Chromium with a generated disposable profile and independent guest/A/B/unverified contexts. It verifies stored malicious text is inert, native forms, corrupt signature-only PNG refusal without answer/slot/object, valid PNG/JPEG preview/public image decode() and naturalWidth>0, Korean search/pagination, revoke and withdrawal. HTTP regressions compare answer/evidence/slot/object counts around corrupt/truncated/MIME-mismatched submissions and compare accepted public bytes against exact original fixtures. Migration recovery uses generated scratch databases, a meaningful notice/account/profile/nickname/application/audit/proof-retry fixture, deliberate 014 rollback, and a 013 pg_dump/pg_restore followed by 014-017/repeat. It never restores over the populated project. Keep the existing Auth/verification suites sequential with other fixture suites. Stop the owned Next server before rebuilding, and stop Supabase with backups preserved after checks. These commands do not scrape or access production.

## Question-author acceptance (Issue #19)

028 adds private `acceptance_events` and one `acceptance_state` pointer per question over the existing 025–027 immutable revisions. 029 exposes the explicit public composition and a direct public revision snapshot. Migrations 001–027 remain unchanged; no migration modifies existing content, IDs, snapshots, evidence or account/notice data. Apply through the pinned local CLI and repeat against the same ledger; never reset a populated stack.

`set_qna_acceptance` is authenticated-only and derives the currently confirmed, active, verified, unrestricted question owner in the database. Answer ownership adds no authority; self-authored answers are allowed. The expected event UUID is an optimistic concurrency token. Initial state uses null; cancellation retains a new token, so an earlier null/token cannot overwrite a later selection. Identical immediate replays/no-ops create no event. Parent NO KEY UPDATE plus target answer SHARE locks serialize changes and exact revision selection with existing editing without the parent KEY SHARE inversion. Withdrawal/revocation/restriction remain serialized by Auth's existing locks.

Each actual transition stores actor/time and prior/current answer and revision in a private append-only audit. History is retained with stable archive identity after provider unlink; ordinary users have no direct table grants or public audit RPC. Restrictive historical FKs protect accepted content/revisions from hard deletion. Future approved moderation must hide content and filter all public current/history/evidence reads while retaining events; this feature introduces no moderation or administrator acceptance authority.

The UI labels selection `질문자 채택`, explains the question author's choice, preserves later answer editing and new contributions, and provides a direct link to the selected revision. A later normalized content/type/evidence revision keeps acceptance and adds a neutral changed-after-selection note; no semantic correctness classifier is introduced. Every rendered answer page contains at most one pinned selected answer plus up to 20 regular answers ordered by original creation time and UUID. Regular pages exclude the selected ID, totals include it, and current-answer navigation uses the same exclusion. Cancellation restores normal creation-order paging, so an old previously pinned answer can return to a later page. Offset pages are deterministic for an unchanged archive, not a frozen multi-request view during new contributions or selection changes.

After the safe production build, use `npm run test:notices:local -- serve` for the guarded localhost production server (the Notice driver targets this same local DB). Run the following sequentially:

```text
npm run test:qna:acceptance
npm run test:qna:acceptance:http
npm run test:qna:acceptance:browser
npm run test:qna:acceptance:migrations
```

These suites verify DB/RPC eligibility and bypass denial, immediate replay/ABA, independent accept/change/cancel/edit/restriction/withdrawal races, accepted evidence/type revisions, 0/1/20/21/41 paging, real cookie HTTP and disposable headless Edge including keyboard feedback and 390px/320px layouts. Synthetic screenshots under ignored `.recon` support visual inspection and contain no credentials. The migration suite uses three generated scratch databases to prove populated 027 forward failure/rollback/ledger/retry/repeat and both pre-feature and post-history dump/restore-forward. It preserves the repository stack and backups. Synthetic fixture cleanup alone uses transactional superuser trigger disable/re-enable after verifying fixture ownership; no runtime RPC or user grant can bypass history immutability.

Preserve the existing private unpublished-evidence compensation limitation; no orphan cleanup worker or production deployment is configured. Stop only the owned production server before rebuilding and stop Supabase without `--no-backup` after verification.

## Revision-scoped answer helpfulness (Issue #21)

030 adds private append-only `helpfulness_events` and one `helpfulness_state` per answer/revision/stable account. 031 adds public counts, historical aggregate counts and optional helpful sorting. 032 enforces the approved first-answer question lock. Migrations 001–029 remain unchanged; use forward application/repeat on the same isolated ledger, without resetting the populated stack.

Authenticated `set_qna_helpfulness` derives the currently confirmed, active, verified, unrestricted writer in the database and rejects self-votes. The answer's current revision and the caller's expected event are both required concurrency boundaries. Parent KEY SHARE followed by answer SHARE pins the evaluated revision against edits. Auth's existing account/verification/restriction locks serialize eligibility changes. Set/switch/cancel append an immutable event; an identical immediate replay/no-op creates none, and stale revisions/tokens conflict. Different accounts have independent state. Public counts derive from stored current selections, with separate helpful and not-helpful totals; ordinary roles have no raw vote/event grants. Current answer DTOs include only the request-derived caller's selection/token, while historical DTOs include aggregate counts alone.

Every actual normalized persisted answer change, including a typo or wording change, creates a new revision starting at zero votes. Identical normalized re-save retains the revision and votes. Previous content, evidence and evaluations remain public through revision history; the current page explains the revision and links previous evaluations. New votes target only the current revision. Answers remain editable after votes/acceptance, and acceptance retains the exact selected revision with the existing changed-after-selection indication. This approved policy allows small edits to reset current counts; history provides transparency but no abuse classifier, report, sanction, reputation or moderation is introduced.

An accepted answer remains pinned. Default regular ordering stays newest; optional helpful ordering ranks the entire regular set by helpful count, then original creation time and UUID, before slicing bounded 20-row pages. Not-helpful counts are separate and do not affect ranking. Direct answer navigation uses the same ranking/pin exclusion; sorting starts at page one, and vote redirects recompute the target's current page. Legacy public RPC arities retain newest behavior; new sort arities require explicit arguments to avoid PostgREST ambiguity. Offset pagination is deterministic within an unchanged snapshot, and answers may move between requests as votes change.

Question editing and deletion are allowed only before the first registered answer. The permanent first-answer marker and current answer existence are checked under the parent lock, so a concurrent first answer cannot bypass the rule. The legacy edit RPC signature remains available for compatibility, but `p_preserve_topic` cannot authorize an edit after an answer. Earlier question revisions remain readable.

Legitimately cast evaluations survive voter withdrawal/provider unlink through restrictive stable-account/revision references; future writes are denied. Existing archive attribution and cleanup decisions are preserved: a voter-only account with unknown attribution still waits for the existing trusted cleanup decision. No new Auth cleanup coordinator is added. Historical evidence and acceptance retain their existing recovery/compensation boundaries.

After the safe production build, start the guarded localhost server with `npm run test:notices:local -- serve`, then run these suites sequentially:

```text
npm run test:qna:helpfulness
npm run test:qna:helpfulness:migrations
npm run test:qna:helpfulness:http
npm run test:qna:helpfulness:browser
```

The provider suite checks actual PostgREST/RLS privacy, concurrent/replayed/ABA transitions, held edit/vote and eligibility races, first-answer locking, evidence/history/withdrawal retention and 0/1/20/21/41 answer composition. HTTP uses native forms/cookies against the production build; disposable installed Edge adds keyboard feedback, independent identities and 390px/320px layouts. The migration suite creates only three generated scratch databases, proving populated 029 forward failure/rollback/retry/repeat and pre-feature/post-history dump/restore-forward. It never restores over the repository stack. Fixture cleanup verifies ownership before transactional superuser immutable-trigger disable/re-enable; no runtime bypass is exposed. Run the affected Auth, Verification, Q&A, Notice, revision and acceptance regressions sequentially, stop the owned server before rebuilding, and preserve Supabase backups on shutdown.
