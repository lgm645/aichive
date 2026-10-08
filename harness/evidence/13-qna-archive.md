# Evidence #13: Q&A Knowledge Archive

Authority: [Task](../tasks/13-qna-archive.md). Approach: [ExecPlan](../../docs/exec-plans/13-qna-archive.md). Evidence is observed against a commit or explicitly identified pending diff; no production or real scraping.

## M0 merged baseline

```yaml
recorded_at: 2026-10-08T20:39:50+09:00
subject_commit: 60e5dfbf5143f7485a9e694db704214319904f94
environment: Windows PowerShell; Node 24.11.1; npm 11.6.2; read-only Git/GitHub inspection
check: merged baseline and Issue/branch preflight
command: git fetch origin --prune; git switch main; git pull --ff-only origin main; rev-parse/status/diff --cached/ls-remote; GitHub PR/Issue/ref/actions/open-issues REST
result: PASS
exit_code: 0
acceptance_criteria: [AC-8]
observed: local main/origin main/actual GitHub main all equal subject. Worktree/index/untracked empty before changes. PR 12 merged at subject; Issue 11 closed completed; old remote verification branch absent. Main Harness quality run 37769316866 success with exact subject. No open Issue existed; created Issue 13 then pushed feat/13-qna-archive from subject. Runtime matches pins.
evidence: https://github.com/lgm645/aichive/actions/runs/37769316866
limitations: Connector access returned 404/422; existing Git credential accessed REST without printing credentials. Initial sandbox fetch denied Git metadata; approved escalation succeeded. Main scraper schedule failures predate this task; scraping not run. Implementation/local/provider/browser checks still NOT_RUN.
```

M1-M8 checks remain NOT_RUN until recorded below. Independent review and production deployment are outside this executor's authorized stopping point.

## M1 archive foundation

recorded_at: 2026-10-08T20:46:03+09:00
subject_commit: 388d7631ca46fa5323d330e542126b2e31a5d341 plus pending 014/schema test/hash manifest diff
result: PASS
check: pinned clean install and archive schema/model checks
command: npm ci --no-audit --no-fund; node --import tsx --test tests/qna/schema.test.ts; focused Auth migration/authorization/withdrawal regression
observed: npm ci installed 80 locked packages, exit 0. Three new schema tests passed: stable FK/provider-unlink preservation, zero raw client grants and accidental-grant RLS denial, normalized plain text/control denial, historical nickname reservation. Existing focused regression results recorded after completion. No schema/runtime migration executes in a request; 001-013 unchanged.
limitations: Memory model uses synthetic Auth/Storage; actual Supabase/CLI/browser still NOT_RUN at this milestone.
Focused Auth regression: PASS, 10 tests/3 files, 0 failed/skipped, exit 0; initial harness format failure fixed before M0 checkpoint and 7 contracts/52 fixtures passed.

## M2 public reads

recorded_at: 2026-10-08T20:52:02+09:00
subject_commit: f824fa69c8b287c8b266b87287762285d4a478f5 plus pending 015/read DTO/validation/read tests/hash diff
result: PASS
check: explicit DTO boundary and database search/pagination
command: node --import tsx --test tests/qna/read.test.ts
observed: Two tests passed, exit 0. Actual memory PostgreSQL queries returned 43 Korean fixtures as 20/20/3 disjoint deterministic tied-timestamp pages; category+search page returned the expected one remaining row. Korean composed/decomposed word-prefix/AND search passed; punctuation/injection-like/no-result inputs returned none. Detail answer page bounded 20 of 21, ownership boolean derived, no private IDs/PII returned, withdrawal/revoke preserve creation-time attribution. Public DTO strips extra mocked fields. GIN simple-config search and category/latest/FK indexes exist.
limitations: Prefix matching of PostgreSQL simple tokens, not Korean morphology/arbitrary substring/semantic search. Live provider/browser still NOT_RUN.

## M3 verified question creation

recorded_at: 2026-10-08T20:56:52+09:00
subject_commit: e9c179814518a32e74d0f23a63f8c1a0e867b5a5 plus pending 016/Auth community/question service/request/tests/hash diff
result: PASS
check: actual memory DB writer matrix, strict service/current identity and bounded request validation
command: node --import tsx --test tests/qna/write.test.ts
observed: Three tests passed, exit 0. Guest/unconfirmed/unverified/revoked/restricted/withdrawn and unverified admin denied by DB. Verified normalized create succeeds, wrong/oversized/empty/control/category inputs deny, extra identity overload absent, rate window denied fourth rapid question and allowed after aged local window. Service checked provider getUser and current backend access; client Auth metadata never authorizes; unknown author/cohort/time fields rejected. Bounded decoder rejects duplicates/unknown fields/invalid percent UTF-8/JSON/oversize; composed Korean/emoji safe plain text preserved.
limitations: Service/DB foundation only; actual Next route/UI/provider/browser acceptance remains M6/M7. Technical limits configurable in protected settings; not account restrictions or content count limits.

## M4 typed multi-answer/evidence foundation

recorded_at: 2026-10-08T21:04:09+09:00
subject_commit: 4a412416fd9b71d24c7304a1dadc0f1202e675d3 plus pending 017/answer service/evidence adapter/form/tests/hash diff
result: PASS
check: multi-answer and official evidence model/security boundary
command: node --import tsx --test --test-concurrency=1 tests/qna/answers.test.ts tests/qna/write.test.ts; focused schema/read/migration regression; npm run typecheck
observed: Six answer/question/request tests passed, exit 0. Multiple same-user/self answers and experience period accepted. Wrong parent/type/missing or other-user evidence denied. Unpublished random image slot unreadable; attached official evidence readable as guest, while direct upload/update/delete denied. Attached slot cannot be abandoned/reused. Server validates PNG/JPEG MIME/magic/5 MiB and never accepts client path/author; compensation deletes only a successfully abandoned unpublished slot, preserving a racing attachment. Required source description/experience period enforced in DB and service. Platform adapter depends only on platform policy/config; feature imports flow toward platform.
limitations: Magic/type/size checks are not a full image parser. Actual decoded browser image and live Storage/RPC concurrency remain M7; no arbitrary PDF/SVG/HTML attachments.
