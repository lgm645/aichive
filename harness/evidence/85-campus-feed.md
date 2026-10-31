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
