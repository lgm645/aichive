# Evidence #85: Campus feed

- subject_commit: 2287b4041e081f43a61a8467d4075642580509bd (starting baseline)
- environment: Windows; Node 24.11.1; npm 11.6.2
- check: read-only preflight
- result: PASS
- observed: GitHub main/local origin main agree; clean isolated checkout created. Unrelated dirty primary collector checkout preserved. User explicitly selected proposal 2.
- limitations: implementation and new verification pending; no deployment/merge/production access.

## Implementation checks — base plus campus-feed diff

- recorded_at: 2026-10-31T17:10:00+09:00
- subject_commit: 2287b4041e081f43a61a8467d4075642580509bd plus explicit uncommitted campus-feed presentation/test diff
- PASS: npm ci --no-audit --no-fund (80 packages); pinned Node/npm; no audit claim.
- FAIL (repaired): first harness rejected Markdown syntax in the Evidence field; changed to the required plain matching relative path. Subsequent harness PASS:37 contracts/52 boundary fixtures.
- BLOCKED (repaired execution): first sandboxed typecheck could not write tsconfig.tsbuildinfo (EPERM); reran in the authorized isolated checkout with writable build cache. Typecheck PASS.
- FAIL (repaired): first full suite:309 tests,307 pass,2 fail. Old logo assertion expected AICHIVE.; contrast fixture read only literal hex and ignored CSS alias/inheritance. Updated the approved logo expectation and generic CSS-variable palette resolution, retaining actual contrast/role assertions.
- PASS: focused entry/profile-guide/readable-UI suite after fixes:28/28, including three new campus contracts. Production Next16.4.3 build PASS.
- PASS: synthetic Q&A preview HTTP200 includes answer-waiting fixture. Preview stubs collector config unavailable, never connects to a provider/DB, and rejects writes.
- BLOCKED: CUA and Node REPL both fail before executing any script: kernel assets cannot be written because a configured path is missing (OS error3). Reset/retry did not repair it. No new browser screenshots, rendered overflow measurements or visual PASS are claimed. Existing proposal captures are reference-only, not proof of this implementation.
- NOT_RUN: production operations, scraping, DB mutations, merge or deployment.
- Outstanding: rerun full suite after fixes; current-source visual verification and independent review; final remote/CI checkpoint.

## Verified implementation checkpoint

- recorded_at: 2026-10-31T17:14:37+09:00
- subject_commit: 79e0d40a66134c4d524902aaf4a6f58091096683
- PASS: local and confirmed remote branch feat/85-campus-feed agree at the full SHA above; [draft PR86](https://github.com/lgm645/aichive/pull/86) attached.
- PASS: full npm test rerun after repaired assertions:309 tests,309 pass,0 fail,153.5s; TEST_CONCURRENCY=2; isolated memory PGlite. This does not execute real scraping.
- PASS: eight synthetic preview GETs returned HTTP200 for notice/list/search, Q&A/member/category/empty/detail, account/admin and subscriptions; synthetic POST returns405. This proves rendering/fixture response only, not browser layout, hydration or live authority.
- Observed: Impeccable detector executed once on changed UI targets. It reported type/radius advisories relative to existing design records, including historical legacy declarations. Design record updates and independent review disposition are separate; no clean detector/visual PASS is claimed.
- BLOCKED: current-source visual capture remains unavailable due to tool kernel-asset initialization; prior concept screenshots are not implementation evidence. Draft remains until AC-2 visual checks and scoped finish review can complete.
- PASS: implementation-head [Linux Harness quality run41183481122](https://github.com/lgm645/aichive/actions/runs/41183481122) completed/success at79e0d40. This is distinct from the later documentation/evidence head.
- Independent source review: [review report](85-campus-feed-review.md); reviewer reproduced34 focused tests and exercised real Q&A SSR across8 synthetic access states. No material functional/GET/permission regression found. Disposition remains recapture for missing current-source visual evidence.
- Design documentation: PRODUCT.md, DESIGN.md and .impeccable/design.json updated for the approved three colors, SUIT,760px feed and visible mobile navigation. Documenter parsed JSON and checked token references/17 local links. One reviewed category preview typo was corrected from scholarship to scholarships. Final documentation inspection is recorded in the independent report.

## Browser recovery and partial visual round — 2026-10-31

- subject_commit: 9f8d8777ad757cf3e85cd8cfc96e827c8de96e86; application code unchanged since79e0d40.
- PASS: this documentation/evidence head's [Linux run41184125807](https://github.com/lgm645/aichive/actions/runs/41184125807) completed/success (install, harness, types, full tests, build); local/remote/PR head matched before this evidence update. PR86 remains Draft.
- PASS: later read-only retry initialized Node REPL, bound the existing browser, and read the notice accessibility tree. Original kernel-asset path failure was not reproduced. No configuration/cache/security changes were made by the agent; cause is unproven.
- PASS (capture availability): twelve actual current-source full-page JPEGs plus concise measurements/GET interaction results are saved in [capture manifest](../../.impeccable/review/85/README.md). Initial .png extensions were corrected to .jpg after checking their JPEG bytes, without re-encoding. These replace absence of evidence only for the observed states; historical failures are preserved.
- PASS (bounded measurement): eight list samples at requested1024/390/320/341 widths reported body scrollWidth equal to clientWidth and visible top navigation. Seven preceding font measurements were loaded; Q&A341 was still loading and needs recapture. Images visibly suggest an asymmetric right edge, so the width numbers are not a complete no-clipping verdict. Verify bounds/capture gutter before classifying layout.
- PASS: actual Q&A native GET search returned the expected question, category navigation retained the submitted query while selecting courses, missing-query results displayed the empty state, and Tab focused the search button with a solid outline. Details in interactions.json; no POST/live session exercised.
- PASS (fixture capture only): dark notice/Q&A list samples used the existing synthetic preview's theme override; independent visual review is recorded separately. No OS theme-switching/all-state accessibility claim.
- BLOCKED: subsequent browser call denied by Work's local-browser setting. The user said it was enabled; reset/rebind still returned the explicit disabled response. No access-control bypass or alternate UI route was attempted. This is distinct from the historical OS error3.
- NOT_RUN: actual notice filter submission after disclosure, long-detail320, settled-font341, clipping/bounds follow-up and full final visual disposition. Current access block prevents these checks and viewport cleanup. Restore the default viewport as soon as browser access returns.
- Independent visual follow-up: reviewer inspected all twelve current JPEGs and two selected-proposal references; verified unchanged implementation and matching JPEG file extensions/paths. Final disposition remains `recapture`: geometry/settled-font/signature-flow evidence is incomplete. No material source defect was proved and no speculative padding fix was made. Source-only review history remains preserved in [the report](85-campus-feed-review.md).
- PASS: evidence-only update ran `npm run check:harness` (37 contracts/52 fixtures) and `git diff --check`; no src/app, preview or test change since the tested implementation. Repeating application tests/build was not warranted by capture/documentation-only edits. Final push/CI receipt is recorded in PR86 with the resulting SHA.

## Final browser round — 2026-10-31T17:56:00+09:00

- subject_commit: 514acbbc072a878369b81e4b63ff3b3a6c2e7811; `git diff --quiet 79e0d40 -- src/app scripts/ui-preview.cjs tests/app` exits0. This round adds captures and records only.
- environment: Windows; Node24.11.1; loopback-only synthetic preview, no DB/provider or real scraper. CUA in-app browser. Earlier local-browser setting denial no longer reproduced; no agent settings/cache change. The preview had terminated; sandboxed startup could not be reached, and host execution of the same loopback-only script restored the connection.
- PASS: [Linux quality run41185562990](https://github.com/lgm645/aichive/actions/runs/41185562990) completed/success at514acbbc; independent remote read confirmed this full SHA before new evidence edits. This is separate from final evidence-commit CI.
- command: `node scripts/ui-preview.cjs`; CUA viewport.set1024/390/341/320×844, navigation and accessibility/layout observation, document.fonts.ready after layout, screenshot(fullPage:false), native GET/disclosure/Tab/scroll checks, viewport.reset.
- PASS: eight top notice/Q&A samples all report fontStatus=loaded, SUIT=true, stable before/after client/body widths, no main descendant protruding past the document right boundary, and24px desktop/16px mobile insets. Search and answer counts remain in the content. General viewport images include both insets and scrollbar with proportionate image dimensions. [Final manifest and observations](../../.impeccable/review/85/final/README.md).
- PASS: prior fullPage artifact was reproduced separately: at390 request it returned375px width after document clientWidth became390, visibly losing the right inset. Diagnostic files are excluded from acceptance; no source padding defect was established or patched. General viewport captures resolve the visual boundary check; exact backend cause remains unknown.
- PASS:23 acceptance JPEGs show document-top lists at all four sizes, lower mobile rows, dark samples, expanded/submitted notice filters, long-detail320 top/body/currentness/form, keyboard focus, empty result and category-search-detail navigation. No post-capture image edit or re-encoding.
- PASS: actual notice source/category GET retains q=장학, source=demo-campus and category=장학, removes page=2, preserves visible selected fields and renders one matching fixture. All expanded fields fit at320.
- PASS: actual Q&A category→search retains category=courses with q=파이썬, then title click opens /qna/demo-course. The detail preview uses a single fixed demo fixture for every ID; no real per-ID retrieval/session continuity is claimed.
- PASS: long-detail320 unspaced URL and preserved line breaks fit; existing locked-question guidance, answer sort, separate helpfulness/currentness and questioner action, expanded currentness choices and answer form remain available. No evaluation/acceptance/answer submission made.
- PASS: native missing-query search shows `조건에 맞는 질문이 없습니다.`; Tab focuses the search BUTTON with visible solid outline and its right edge inside the content. Final sampled browser warning/error log empty. Temporary viewport reset.
- NOT_RUN: live authentication, production data/POST, OS theme switching, broad accessibility certification, merge/deployment. Existing source/SSR/service tests have separate scope.
- PASS: independent full visual re-review inspected all23 acceptance JPEGs plus stable layout/interactions and unchanged source, resolved the prior four evidence findings, and returned `disposition: ship` with no remaining material fix. [Dated full review](85-campus-feed-review.md). Its approval is scoped to Task85 synthetic presentation/observed GET, not live auth/POST/merge/release.
- Final evidence-head harness/push/CI receipts follow when observed; no prior failure is rewritten.
- FAIL (repaired metadata): harness rejected the unsupported checkpoint State `reviewed`; changed to the schema's `ready-for-review`. This changed no application source or acceptance criterion.
- PASS: repaired final evidence diff ran `npm run check:harness` (37 contracts/52 deterministic fixtures) and `git diff --check`, exit0. Application source remains unchanged; the resulting evidence-commit SHA, remote confirmation and required final CI receipt are maintained in PR86 to avoid a self-referential commit record.

## Approved merge and Production release — 2026-10-31

- subject_commit: fd46dc69708c1e13d6f697babc2693b77c5c74b2 (reviewed UI/evidence head before release metadata).
- PASS: [quality run41186803979](https://github.com/lgm645/aichive/actions/runs/41186803979) completed/success,5m16s; all PR checks passed, remote/local full SHA matched and PR86 was ready for review. The user then separately instructed `병합, 운영 배포 진행`.
- PASS: release preflight found PR86 OPEN, non-Draft, MERGEABLE/CLEAN, headfd46dc6 and base2287b404 matching the inspected remote. Existing Vercel team/project aaa124/aichive (prj_fBb8MKfCf3BoUCuETO0qkkzBxpgM) owns verified public alias aichive-eight.vercel.app; current READY Production dpl_AjaDxTVDzk4YcuHUFtGzuyNR4TEj has the main2287b404 source and all three existing aliases. This build is the rollback baseline.
- Scope: metadata/documentation update only before merge; runtime source remains79e0d40. Preserve data, settings, permissions and collector/hourly pin. No secrets retrieved, production DB operation, authenticated POST, real scraping or notice_all action.
- Required receipts after this metadata commit: exact-head CI success, matched-head squash merge, main CI, exact-main-SHA READY Production/alias mapping and public GET/browser smoke. Resulting self-SHAs and release observations are recorded in PR86.
- PASS: release-metadata `npm run check:harness` (37 contracts/52 fixtures) and `git diff --check`, exit0. No executable source change; final required CI still runs on the ensuing PR head.
- PASS: independent read-only review of metadata heade0869e8 found the explicit release approval, target and GET-only limits consistent with the existing scope, with no executable or collector-pin change. Clarified the product snapshot's release-status wording to avoid implying smoke had already completed. Exact-head CI and actual release observations remain separate.
