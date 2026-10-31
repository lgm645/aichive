# Task #85: Apply campus feed to notices and Q&A

## Contract

- Issue: https://github.com/lgm645/aichive/issues/85
- Product requirement/decision: [SPEC](../../docs/product/SPEC.md) D-07–D-12; user selected proposal 2 캠퍼스 피드 on 2026-10-31, preserving PC/mobile balance and three colors.
- Outcome: readable centered single-column notice and Q&A feeds with visible mobile navigation, Korean title/excerpt hierarchy, compact categories and clear answer counts.
- Base commit: 2287b4041e081f43a61a8467d4075642580509bd
- Dependencies: existing presentation, self-hosted SUIT and unchanged service contracts.
- Allowed modification areas: src/app presentation components/styles (no mutation/provider handlers), scripts/ui-preview.cjs, tests/app, PRODUCT.md, DESIGN.md, .impeccable design/surface records, this task/evidence, scoped design documentation and docs/PROJECT_STATE.md for the approved merge/release snapshot.
- Forbidden modification areas: feature services, DB/schema/migrations, credentials, collector/refresh logic and schedules, permission checks, dependencies, notice_all and unrelated checkout changes.
- Non-goals: timetable/notifications/bookmarks, new data or API features, synthetic content in production UI, database/credential/collector changes or production write QA.
- Acceptance criteria:
  - AC-1: Notice/Q&A feeds adopt the selected campus layout, shared top navigation and only #ffffff/#202124/#c8102e UI colors.
  - AC-2: At 320/390px, Korean titles wrap, search/category/source controls remain accessible, and content has no horizontal overflow; desktop is scannable.
  - AC-3: GET search/filter/page values, safe direct original links, KST date provenance and existing author/evaluation/permission contracts remain unchanged.
  - AC-4: Pinned safe npm ci, harness/typecheck/test/build and synthetic browser checks are observed with scoped independent review.
  - AC-5: Commit/push/remote confirmation and reviewable PR are recorded; merge/release are separate.
  - AC-6: Following the user's separate merge/production approval, merge the checked PR86 head, confirm a READY Production build of that main SHA on the existing AICHIVE aliases, and observe public notice/Q&A GET rendering without writes or scraping.
- Required verification: npm ci, npm run check:harness, npm run typecheck, npm test, npm run build with DB_DRIVER=pglite, PGLITE_DATA=memory://, DATABASE_URL absent and NEXT_TELEMETRY_DISABLED=1; synthetic UI preview and relevant GET/presentation regressions.
- Approval boundaries: the user separately approved `병합, 운영 배포 진행` on2026-10-31. This authorizes PR86 merge and Production release to the existing AICHIVE Vercel project (aaa124/aichive, prj_fBb8MKfCf3BoUCuETO0qkkzBxpgM), with read-only public HTTP/browser smoke checks. No notice_all access, DB/schema/credentials/collector changes, authenticated production writes, access-rule expansion or unrelated deployment.
- ExecPlan: none; contained presentation work with unchanged feature services.
- Evidence: ../evidence/85-campus-feed.md

## Checkpoint

- State: ready-for-review
- Branch: feat/85-campus-feed
- Last remote checkpoint SHA: fd46dc69708c1e13d6f697babc2693b77c5c74b2
- Last verified commit SHA: fd46dc69708c1e13d6f697babc2693b77c5c74b2 (Linux CI41186803979 PASS; unchanged application source, final synthetic visual/GET round reviewed)
- Last completed milestone:309 tests/build and CI pass; final23 viewport captures, eight stable loaded-font geometry samples, native notice/Q&A GET, long-detail320, focus/empty and dark samples reviewed. Independent final disposition: ship. Historical capture/tool failures retained separately.
- Next exact action: commit/push the approved release metadata, confirm its final-head CI, squash-merge PR86 against the matched head, then observe the Git Production build/main CI and existing aliases. Preserve the old READY Production deployment for rollback; store resulting merge/deployment/HTTP receipts in PR86.
- Blockers: none in the scoped synthetic presentation verification. Earlier initialization/setting/local-server failures no longer reproduced after recovery; no security or settings bypass.
- Checks still required: release-metadata harness/CI, merge/main CI, exact-SHA Production READY/aliases and public read-only smoke checks. No remaining material UI finding; live authentication/POST remains outside scope.

## Implementation discoveries

- 2026-10-31: Current main already uses self-hosted SUIT, static shared navigation and readable original-title links. Preserve these; the selected proposal changes composition and palette, not contracts.
- 2026-10-31: Independent source review is [recorded separately](../evidence/85-campus-feed-review.md). Source-level review and historical proposal screenshots cannot replace current-source visual verification.
