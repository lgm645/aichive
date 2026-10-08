# Q&A Knowledge Archive execution plan

Purpose: implement the public create/read archive foundation in [Issue #13 Task](../../harness/tasks/13-qna-archive.md). The Task owns scope/acceptance/checkpoint; [Evidence](../../harness/evidence/13-qna-archive.md) owns observations. This plan owns sequencing and technical approach.

## Verified start and interface map

Merged base is recorded in the Task. Auth uses user-scoped Supabase SSR, provider-confirmed identity and stable `auth_private.accounts.account_id`. Membership, restriction and capability are separate. `src/auth/account.ts` and `public.ts` provide the current identity contract; `withdrawal.ts`/platform lifecycle adapter perform authoritative withdrawal before provider cleanup. SQL 001-013 and pinned nickname canonicalization are immutable. Public `account_profiles` is owner-only; raw private tables have RLS/no client grants. Notices still use their separate PGlite/PostgreSQL driver; Q&A will never use that global cache/connection for user writes.

## Approach

- Add hidden `qna_private` normalized questions/answers with immutable UUIDs, stable author FK, creation-time safe attribution, timestamps, category/type metadata. Published rows are append-only for client roles.
- Auth-owned narrow DB helpers derive/lock writer identity and retain archive/nickname attribution; Q&A routines call those helpers. Snapshot nickname/cohort is intentional: revoked/current renamed identity must not rewrite historical attribution. All historical published nickname keys reserve against another account using existing pinned key semantics.
- Public SECURITY DEFINER RPCs use empty search_path, qualified objects, explicit DTO fields and minimal EXECUTE. No raw table SELECT/INSERT/UPDATE/DELETE for clients. Auth-derived ownership boolean is per-request and never an account ID.
- PostgreSQL simple-config full-text GIN search with AND word-prefix matching supports Korean whitespace-delimited words; no morphological/semantic search claim. Normalize Unicode consistently. Latest timestamp plus UUID tie-break; bounded page/limit. One list/count data query, no network N+1.
- Bounded streaming forms and plain-text React rendering; reject duplicate/unknown fields, controls and oversize. Same-origin POST composition reuses Auth cookies/current identity. Atomic DB write windows protect direct RPCs and server routes; technical limits live in protected settings.
- D-08 official evidence supports only bounded PNG/JPEG through a narrow server upload boundary and immutable random object IDs; public content evidence is separate from private verification proofs. Storage must deny direct client mutations and unlinked/private object reads. No arbitrary HTML/SVG or user-supplied object path.
- Next list/new/detail compose Q&A public service contracts; public reads tolerate guest state. Verified CTA/forms derive current backend gate; login/verification links describe denied states. New answer appears after submission; category/search/page filters are preserved.

## Ordered milestones

1. M0: inspect Git/GitHub/main/code/canonical docs; discover/create actual Issue; branch; Task/Evidence/plan. Checkpoint and continue.
2. M1: forward schema/settings/Auth helpers/RLS/minimal grants; migration hashes and negative model tests. Checkpoint and continue.
3. M2: safe public RPC/DTO/search/category/pagination; unit/model fixtures including Korean and tied ordering. Checkpoint and continue.
4. M3: trusted question service/request validation, current eligibility and DB gate; guest/unverified/revoked/restricted/forgery/rate tests. Checkpoint and continue.
5. M4: typed multi-answer/evidence workflow with same-author and concurrency safety; no-storage-bypass tests. Checkpoint and continue.
6. M5: actual withdrawal/revoke/provider deletion/archive/nickname regressions and no user mutation; preserve old Auth behavior. Checkpoint and continue.
7. M6: UI and proxy/nav composition; relevant type/build checks. Checkpoint and continue.
8. M7: guarded full local Supabase migrations/Auth/PostgREST/Storage, scratch failure/recovery, production-browser A/B/guest/unverified/revoke/withdrawal/XSS, Korean search; repair observed failures. Checkpoint and continue.
9. M8: all local required checks/audits, complete-range executor security review, exact code HEAD CI, metadata-only checkpoint, exact final HEAD CI and clean local/tracking/actual remote. Stop for fresh-context independent review, without PR/merge/close/deploy.

## Risks and recovery

No destructive down migration and no resetting populated local state. Failed SQL transactions roll back; raw repeats may refuse while canonical CLI ledger skips applied versions. Recovery uses generated scratch databases/backups only, preserving meaningful notice/account/verification fixtures. Stop before resolving a real populated nickname collision or changing policy. Keep credentials in child-process memory; suppressed provider errors cannot leak secrets. Only synthetic fixture rows/objects/profiles are cleaned by runners. Use pinned runtime and bounded test concurrency where Docker/PGlite memory requires it. Checkpoint scoped commits/push/full remote SHA after meaningful work; never amend/rebase pushed history.

## Changes to approach

- Initial canonical reading expands the minimal example with required category and all three D-08 answer types/evidence. The create/read slice remains independently complete; interactions/revisions/moderation are separate contracts. No new product policy or architecture choice outside the approved modular monolith is introduced.
- M7 observed the existing exact login return-path allowlist omitted Q&A. Extended it only with list/new/UUID detail and tested hostile external/encoded/nested/query paths; actual rebuilt browser/HTTP passed. Scratch recovery compares explicit effective grant fields because generated database catalog names differ. Failed attempts and completed actual results are in Evidence.

## Executor stopping checkpoint

All ordered code milestones and actual integration/ordinary/security checks passed on ce0021a1c3253145ae4c01a61129234df1266250, including exact code-head Harness quality run 37780065873. Owned runtime services were stopped with local data backups preserved. Task/Evidence own the result counts and documented limitations. Only final metadata-head CI and clean remote confirmation follow this record; their resulting SHA/run are recorded in Issue #13 before the executor stops. The next executor action is the user's required fresh-context independent review, with no PR, merge, Issue closure or deployment here.

## Fresh-context review remediation

The independent review of final 85aa9f1ae16b211c4f94c8805d23112ee7a407dd failed one mandatory image-decode MAJOR. It supersedes readiness above; historical observations remain unchanged. Keep this repair bounded to the Task's AC-9.

1. Establish reviewed local/tracking/actual remote equality and clean state. Add service regressions that fail the old signature-only implementation. Reuse the already locked sharp, validate actual format and complete pixels with fixed byte/dimension/pixel/channel/time bounds before slot/upload, discard decoded raster and upload original bytes. Preserve Auth/gates/Storage policy/schema.
2. Expand existing Q&A HTTP/browser suites with signature-only/truncated/corrupt PNG/JPEG and mismatch denial, unchanged DB/Storage artifacts, original valid PNG/JPEG public bytes and actual production Edge decode/render. Rerun related provider/Storage/multiple/type/lifecycle/XSS paths. Do not build orphan cleanup; keep the non-blocking NOTE unresolved.
3. Run every required ordinary check/audit, inspect complete diff/security/frozen paths and ignored recon helper. Commit/push scoped repair, observe exact repair code CI, then metadata-only checkpoint and exact final CI/clean remote. Stop for **fresh-context re-review of Issue #13**, without PR/merge/deploy.

Repair code milestone complete on ff513239313496815fc37facd9b7f1744702bd08: old-code regressions failed; fixed full decoder and actual Supabase/production Edge regressions passed; 88 tests/26 files, both audits zero, typecheck/build/harness seven contracts/52 fixtures and complete security inspection passed. Exact code Harness quality run 37792885947 completed SUCCESS. Owned local services stopped with backups preserved. MAJOR is resolved by executor evidence; the non-blocking private-orphan NOTE stays unresolved. This finalization changes only Task/Evidence/ExecPlan; confirm its own exact CI and clean remote externally in Issue #13 before stopping. Next exact action: **fresh-context re-review of Issue #13**.
