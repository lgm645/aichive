# Evidence #15: Personalized Notice Subscriptions + Unified Notice Feed MVP

Contract: [Task #15](../tasks/15-notice-feed.md). Plan: [ExecPlan](../../docs/exec-plans/15-notice-feed.md). Records describe observations, not intended results.

## M0 preflight

```yaml
recorded_at: 2026-10-09T02:58:41+09:00
subject_commit: d065f7a83572e24ea024159d10ab7da2e972d7cd
environment: Windows; Node 24.11.1; npm 11.6.2; no database writes
check: merged-baseline and actual Issue/branch discovery
command: git fetch origin --prune; git status --porcelain=v1 --branch; git rev-parse HEAD main origin/main; git ls-remote origin refs/heads/main refs/heads/feat/13-qna-archive; git switch main; git pull --ff-only origin main; GitHub browser PR/Issue/main/Actions/open-Issue inspection; git switch -c feat/15-notice-feed; git push -u origin feat/15-notice-feed; git ls-remote origin refs/heads/feat/15-notice-feed
result: PASS
exit_code: 0
acceptance_criteria: [AC-1]
observed: Local main, origin/main, actual Git remote main and GitHub main/PR merge link match the full subject SHA. Main worktree/index/untracked clean; one worktree. PR #14 MERGED; Issue #13 CLOSED(completed); feat/13-qna-archive deleted remotely and no local matching branch. Actual main includes Auth/verification/Q&A source/migrations. No open Issues; created actual Issue #15 and new unstacked feat/15-notice-feed, pushed/tracking and remote-confirmed at base SHA.
evidence: https://github.com/lgm645/aichive/actions/runs/37819318540 — actual main Harness quality completed successfully at d065f7a; https://github.com/lgm645/aichive/issues/15
limitations: Main quality CI is not new feature verification; no production operations or scraper workflow execution.
```

Initial sandbox Git FETCH_HEAD write and Docker named-pipe read were denied; authorized scoped escalated Git fetch/pull/push and Docker version subsequently PASS. Docker reports healthy Linux server; runtime pin matches. Connected GitHub app returns repository 404/issue-search 422; GitHub CLI absent. Automatic approval review rejected extracting Git credentials for REST as credential probing/unauthorized reuse; that command did not run and no credentials were read/output/stored. Existing authenticated GitHub browser safely supplies actual status and Issue creation; no outstanding environment blocker.

## M1 foundation

```yaml
recorded_at: 2026-10-09T03:13:27+09:00
subject_commit: a6b876004774c91740f3aa593469d6ee1ee04fee plus uncommitted 018 migration, model.test.ts and checksum-manifest additions
environment: Windows; Node 24.11.1; npm 11.6.2; PGlite memory; dedicated loopback Supabase/Docker Linux
check: source/subscription/default/withdrawal model and actual migration preservation
command: node --import tsx --test --test-concurrency=1 tests/notices/model.test.ts tests/auth/migration.test.ts; npm run check:harness; pinnedCli start (excluded ancillary services); pinnedCli migration up --local twice; local postgres in-memory before/after table comparison
result: PASS
exit_code: 0
acceptance_criteria: [AC-2, AC-4, AC-8, AC-9, AC-11]
observed: Six focused tests pass, zero failures/skips. Full legacy row/account preservation, unknown historical source backfill as retired, injected 018 transaction rollback/retry, source FK, canonical defaults once, no preference reset after nickname/ensure/settings, withdrawal preferences removal, raw role/helper denial and accidental-grant RLS denial pass. All reviewed old migration checksums pass. Harness eight contracts/52 fixtures pass. Actual local stack start succeeds; 018 applies and repeat skips recorded versions; ledger contains 18 versions through 202610090018; seven pre-existing Auth/profile/verification/Q&A tables compare exactly unchanged. Existing local stack had no legacy notices/app_meta table; new empty notices/bootstrap is established, while populated-notice preservation is proven in memory and remains required in actual scratch recovery.
evidence: concise observed runner summaries; no raw DB rows, keys, provider diagnostics or logs saved
limitations: Actual subscription/feed/PostgREST/browser behavior not yet implemented or established; real concurrency/plan/recovery remain M7.
```

## Outstanding feature verification

M6 recorded 2026-10-09T03:48:29+09:00; subject 9f24f322ec3099c453100f000c732ee2898f398f plus uncommitted 023/catalog/UI/safe-rendering/Auth navigation/architecture/test/checksum changes: PASS `node --import tsx --test --test-concurrency=1 tests/notices/catalog.test.ts tests/auth/migration.test.ts` (5 cases, zero failures/skips), typecheck and harness (8/52), and production `npm run build` with safe memory DB, exit 0. AC-5/9/10: all new routes compile as dynamic SSR; forms have bounded strict payloads and same-origin/account gates, authoritative 303 results, pending state and generic error messages. My feed is the default notice entry with separate all/source/detail/request routes; guest login CTA/no private fallback, unverified subscriptions, no-subscription/no-notice/no-match states, Korean literal search and page controls are implemented. Catalog test demonstrates active/all/own filtering before bounds across 66 sources and A/B isolation. Notice return paths accept only fixed local routes/source namespaces, denying query/traversal/scheme/encoded delimiters. Existing root/RSS reject unsafe rendered link schemes while retaining valid original links, GUIDs, cache/cooldown and exact KNU internal redirect. Initial sandbox build failed Windows Turbopack junction creation (access denied); the identical safe build under authorized normal workspace access PASS. This is compilation/model evidence, not actual browser behavior; M7 remains required.

M5 recorded 2026-10-09T03:34:13+09:00; subject 0087ddbb932df999b7d32c43a2c529920171f80b plus uncommitted 022/requests/management/collector integration/runbook/checksum/tests: PASS `node --import tsx --test --test-concurrency=1 tests/notices/requests.test.ts tests/notices/ingestion.test.ts` (4 cases, zero failures/skips), typecheck and harness (8/52), exit 0. AC-2/4/6/7/8/9: actual shared collector/adapters operate only on mocked repository targets, despite DB metadata pointing to loopback/metadata addresses; same-source duplicate becomes one stable ID, title update/re-ingestion preserves first-seen and original link, missing publication/KST and source failure preserve stored rows, paused/retired targets perform zero fetches, cooldown remains atomic. Memory SQL validates verification/restriction gates, exact duplicate rejection, requester privacy/cancellation/withdrawal unlink, four noncancelled statuses, planned cancellation retention, rejection reason, explicit notice_source_manager (ordinary admin/reviewer denied), trusted active registration before support, no automatic subscription, metadata identity stability, new defaults affect later accounts only and audit persistence/revocation. File/FTP/script/credential URLs deny; stored loopback/metadata candidates are not accessed. Real provider/ingestion/browser/recovery remains M7.

M4 recorded 2026-10-09T03:22:09+09:00; subject d7d0fce1be41830def8c1cf3530305e814fd3b05 plus uncommitted 021/private-feed service/tests/checksum: PASS `node --import tsx --test --test-concurrency=1 tests/notices/feed.test.ts` (2 cases, zero failures/skips), typecheck and harness (8/52), exit 0. AC-5: 93 Korean notice fixtures across A/B/C; User A sees only A/C (50+12, stable disjoint tied-time pages), User B only B (31). Source/substring filters remain within owned subscriptions. Unsubscribe A and subscribe B produces B/C; zero subscriptions produces an empty personalized feed and explicit has_subscriptions=false, never public fallback. Paused subscribed history remains visible with state, as D-12 requires. Guests/withdrawn/forged-owner/unbounded page attempts deny, while public all feed remains accessible. Actual provider/query plan/browser observations remain M7.

M3 recorded 2026-10-09T03:18:14+09:00; subject bb44ec6cd86ac9a50f5f9a782453668113dbbcae plus uncommitted 020/subscription services/form/tests/checksum: PASS `node --import tsx --test --test-concurrency=1 tests/notices/subscriptions.test.ts` (3 cases, zero failures/skips), typecheck and harness (8/52), exit 0. AC-3/8/9: account identity is provider/SQL-derived; unique private rows, repeated subscription/unsubscription and retained retired-source no-op are safe; actual changes only consume the 60/minute configurable technical budget. Unverified/revoked/community-restricted subscriptions pass; guest/unconfirmed/withdrawn, raw mapping/helper, missing/inactive new subscription and forged owner/role/email/Auth ID/URL fields deny. A/B DTOs contain only each account's source status with no account identifiers. Malicious loopback/metadata/file/FTP URL fields are rejected and no arbitrary fetch operation exists. Actual multi-connection provider/browser concurrency remains M7.

M2 recorded 2026-10-09T03:13:27+09:00; subject 7bb0f86a4ca29f300511a2bf3de4099b273388e9 plus uncommitted 019 migration/src/notices public-read/validation/read.test/checksum additions: PASS `node --import tsx --test --test-concurrency=1 tests/notices/read.test.ts` (2 cases, zero failures/skips), `npm run typecheck` and `npm run check:harness` (8 contracts, 52 fixtures), exit 0. AC-2/5/9: eleven active sources; paused historic source still readable; 55 Korean rows exercise bounded nonoverlapping deterministic pages, literal NFC Korean substring/category/source filters, missing-publication observation fallback, no internal keys and generic errors. SQL/TS guards reject unsafe/credential/malformed schemes and preserve the exact source-bound knu-main redirect; untrusted text remains text in DTO. Joined bounded query carries source composites without per-row source lookup. Actual 019 provider/HTTP/browser observations remain NOT_RUN until M7.

M0 contract/plan/evidence diff: `npm run check:harness` PASS, eight contracts and 52 deterministic boundary fixtures. Initial Markdown Evidence field failed the checker; corrected to its required relative-path format and recheck PASS. `npm ci --no-audit --no-fund` PASS, 80 locked packages installed under Node 24.11.1/npm 11.6.2. No dependency/lockfile change.

M7-M8 actual isolated provider/ingestion/browser/migration recovery, security/regressions, full verification and exact candidate/final CI: NOT_RUN at this UI checkpoint. No feature completion claim.
