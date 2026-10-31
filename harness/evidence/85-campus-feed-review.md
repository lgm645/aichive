disposition: recapture

Subject: Issue #85 / PR #86, complete `origin/main...HEAD` range `2287b4041e081f43a61a8467d4075642580509bd..79e0d40a66134c4d524902aaf4a6f58091096683`. Branch `feat/85-campus-feed`; clean working tree and matching remote implementation SHA independently confirmed. This is an independent source review with the requested five-section report; the visual evidence gate remains failed. A follow-up inspection covers the uncommitted PRODUCT.md, DESIGN.md and .impeccable/design.json documentation update against this implementation snapshot; the parent owns the subsequent final checkpoint SHA.

Missing inputs: current-source desktop/mobile captures and 320px evidence for notices and Q&A. Existing review JPGs explicitly document Task #71; they were not treated as evidence for this head. Parent reports CUA/Node REPL kernel asset initialization fails with missing-path OS error 3. No browser was run by this reviewer. The approved local-extension route exempts a concept seed, QUALITY BAR tournament, image comp and comp-diff pipeline.

## persistence

- PASS: PRODUCT.md and the user-selected campus-feed surface contract exist. The full 15-file PR diff stays within presentation, synthetic preview, tests and scoped records; no feature service, mutation handler, DB/schema, collector, credential, dependency or permission implementation changed.
- RESOLVED / PASS, documentation follow-up: PRODUCT.md, DESIGN.md and .impeccable/design.json now describe the selected campus feed, exact three base colors, SUIT, 760px reading column, 12px controls/24px category pills, joined GET search, answer counts and actual light/dark semantic roles. Current-source capture limitations and historical-image provenance remain explicit. Independently parsed the sidecar, confirmed its embedded hex colors use only the three approved values, and checked 17 local Markdown references. The initially invalid preview category URL was corrected to `/qna?category=scholarships` and independently checked against the real Category keys. No material documentation mismatch remains in this scoped pass.
- PASS, independently reproduced at the implementation SHA: Node 24.11.1/npm 11.6.2; `node --import tsx --test tests/app/entry-flow.test.ts tests/app/profile-guide.test.ts tests/app/readable-ui.test.ts tests/app/navigation-visibility.test.ts`, 34/34, exit 0. Environment: DB_DRIVER=pglite, PGLITE_DATA=memory://, DATABASE_URL removed, NEXT_TELEMETRY_DISABLED=1.
- PASS, independent synthetic SSR exercise of the real Q&A page/shared/feed components: eligible, guest, unverified, revoked, restricted, profile_required, withdrawn and unavailable; all eight preserve service query/category/page forwarding, GET search, encoded pagination and gated question-writing entry. No live service or POST used.
- PASS: `git diff --check origin/main...HEAD`. Parent reports the final full suite at implementation SHA 79e0d40 passed 309/309 in 153.5s and implementation CI run 41183481122 succeeded. These, and npm ci/harness/typecheck/build observations, are separate from this reviewer's reproduction. Final documentation/evidence-head remote confirmation and CI remain the parent's checkpoint responsibility.

## fidelity

Source conformance only; no rendered element matrix or visual approval is established.

| Contract promise | Source observation |
| --- | --- |
| THESIS | Notice and Q&A shells share a centered 760px reading width; title content remains complete. Actual readability and desktop/mobile balance require captures. |
| OWN-WORLD / TYPE | Existing self-hosted SUIT is preserved. Three base colors are white #ffffff, ink #202124 and red #c8102e; dark mode swaps semantic paper/ink roles. This is token inspection, not a computed all-state contrast verdict. |
| OWN-WORLD / MATERIAL / GROUND | Plain CSS reading surfaces, rules, joined search and category links implement the specified material; no raster or invented physical decoration added. Ground values are source-confirmed only. |
| STORY | Native GET remains; category links encode and preserve the submitted query while resetting page, and search retains category. Existing validation and pagination remain in use. |
| FIRST VIEWPORT | Header/nav remain in the DOM at mobile sizes. Eligible-only writing entry and other access-state guidance survive the extraction. Two-line excerpts and answer counts are present. Actual first-viewport composition and overflow are unverified. |
| FORM / truth | Explicit proposal 2 selection is recorded. Preview fixtures are development-only and labeled synthetic; its HTTP method restriction and service stubs remain. Existing direct originals, KST provenance, attribution, evaluation and author controls are unchanged and covered by the focused tests. |

No material functional, GET, authorization or source-level accessibility regression found in the inspected diff. Static markup tests do not establish native browser behavior, hydration, focus visibility, font loading, computed contrast or responsive overflow.

## ceiling

Unscored: current-head captures are absent, so commitment, density, typography, ground and responsive finish cannot receive a ship verdict. Parent's single detector run reported old-token advisories and pre-existing sizes; it is not a clean-detector or visual PASS. No second detector pass was run.

## material_fixes

1. Evidence gate / AC-2 and AC-4: recapture current-source notices and Q&A at desktop, 390px and 320px, including document top, complete long Korean titles, native search/category/source controls, keyboard focus and absence of horizontal overflow; inspect light/dark states and rerun the full visual finish review. Historical images cannot discharge this gate.
2. Workflow / AC-4 and AC-5: carry the observed implementation full-suite/CI results into the final records with their actual subject SHAs, confirm the final documentation/evidence pushed head and its CI, and retain the visual blocker; do not promote this source review into a visual acceptance or merge/release approval.

## keep

Preserve complete Korean titles, encoded native GET state, direct safe original links and KST provenance, independent evaluation meanings, current author/capability gates, three base colors and the centered reading stream while completing visual verification.

---

disposition: recapture

Visual recovery follow-up — 2026-10-31T17:37:47+09:00. Subject: `9f8d8777ad757cf3e85cd8cfc96e827c8de96e86`; `git diff --quiet 79e0d40..9f8d877 -- src/app scripts/ui-preview.cjs tests/app` exited 0, so the implementation reviewed above is unchanged. This dated follow-up preserves the earlier source-only review and its failed capture attempt. The browser/Node REPL initialization later recovered and the parent produced genuine current-source synthetic captures through CUA. A later settings gate now reports “Local browser use is disabled in Work settings,” including after reset/rebind; this reviewer performed no browser action and used no alternative browser technology.

## persistence

- PASS: inspected each of the twelve saved images once under `.impeccable/review/85/`: `notices-1024.jpg`, `qna-1024.jpg`, `notices-390.jpg`, `qna-390.jpg`, `notices-320.jpg`, `qna-320.jpg`, `notices-341.jpg`, `qna-341.jpg`, `notices-dark-390.jpg`, `qna-dark-390.jpg`, `qna-empty-390.jpg`, `qna-focus-390.jpg`. All show the document top, the named notice/Q&A variant and legible populated or empty content; none is blank or black. Task #71 images were not used. The two selected-proposal Q&A reference images were separately inspected as comparison references, not implementation evidence.
- Evidence gate NOT CLEARED: capture geometry is unresolved. The original `.png` filenames contained JPEG bytes; the parent renamed all twelve to `.jpg` without re-encoding, and the final matching filenames were verified on disk. Their actual widths are 1009px for the named 1024 captures, 375px for 390, 326px for 341, and 304px for 320. `metrics.json` records corresponding client/body widths of 1009, 375, 326 and 305. Visible content retains a left inset but reaches the right image edge on mobile; the desktop stream centers near the requested 1024px midpoint rather than the saved 1009px midpoint. A capture crop/scrollbar gutter or rendered geometry discrepancy must be distinguished before declaring right padding, focus boundaries or no clipping correct. Equal scroll/client widths alone do not establish that.
- `qna-341.jpg` is additionally provisional: its recorded `fontStatus` is `loading`. Other seven primary viewport captures record `loaded`. The user-reported 341px viewport needs a settled-font recapture before its lettering/wrapping can be accepted.
- PRODUCT.md, DESIGN.md and the sidecar retain the resolved source conformance recorded above. The small follow-up wording changes in PRODUCT.md, DESIGN.md, the task/evidence records and the new capture manifest were inspected: they now preserve the original failed stage, distinguish later partial recovery from the current settings gate, and retain the right-edge/font/missing-interaction limits without claiming visual acceptance. All twelve final `.jpg` references were independently verified to exist and contain JPEG bytes. No concept seed, QUALITY BAR tournament, raster production or comp-diff is owed under the approved local-extension route. No detector rerun was performed.

## fidelity

The evidence gate prevents a formal fidelity approval. These are provisional observations of the visible regions, not a scoring matrix that clears the compromised capture boundary.

| Element / promise | Observation and authority |
| --- | --- |
| THESIS / centered reading stream | Desktop notice and Q&A screenshots present one bounded stream with clear title-to-metadata hierarchy. Mobile reflows into one reading column with visible navigation. Symmetric inset and full right-edge geometry remain unproven. |
| TYPE | Visible SUIT lettering is coherent, Korean titles wrap in the 320/390 captures, and full titles remain readable. Existing SUIT is an explicit FORM adaptation from the proposal; no display-face substitution is required. 341px Q&A font settling is unresolved. |
| MATERIAL | Plain white/ink fields, horizontal rules, joined search and outlined category pills keep the specified campus feed material. No decorative card grid, simulated physical texture, pictures or invented counters appear. |
| GROUND / three-color roles | Light screenshots show white ground, ink text and red actions; dark captures use ink ground and paper text with red filled actions. No warm-cream or blue-slate ground drift is visible. Exact token authority is the current source and DESIGN.md, rather than JPEG edge/antialiasing colors. |
| Shared navigation / FIRST VIEWPORT | Brand, current top-level destination, existing section destinations, heading and search are visible at the named desktop/mobile sizes. The additional section navigation and “내 계정” destination retain actual application routes under the contract's product-truth adaptation. |
| Q&A row / answer count | Title, category/attribution, two-line excerpt and separate numeric answer column visibly retain proposal 2's topology. Zero answers include the words “답변 대기”; no accuracy, acceptance, reputation or popularity claim was added. Mobile metadata wraps before titles or counts overlap. |
| Writing action / search | The eligible fixture shows “질문 작성”; the guest empty-state fixture shows the existing participation guidance and login link. Red joined submit and 12px action corners follow the committed tokens; the proposal's black search/square action are comparison details, not requirements that override the surface contract. |
| Notice truth | Long notice titles wrap; source, category, attachment and distinct publication/first-observation wording remain visible. Separate original links and the original-title link contract were already source-tested. Collection status/manual-refresh guidance remain existing disclosure/control content. |
| Empty / focus / STORY | Empty Q&A clearly states no matching questions. The saved focus image shows a separated outline on the search button; its complete right boundary still depends on capture-geometry confirmation. `interactions.json` records actual successful Q&A search, category URL retention (`q=파이썬&category=courses`), empty result and BUTTON focus with a solid outline. |
| FORM / truth | Synthetic fixture labeling is visible below the product; it is development chrome and not a shipping feature. No production account, live mutation, scraping or deployed hydration was exercised by these captures. |

No new material implementation defect is established by the visible portions or unchanged source. Native notice source/category submission and opening a long Q&A detail at 320px remain unobserved. The saved list screens do not establish the complete question-to-answer-controls portion of the signature interaction.

## ceiling

Within visible regions, the approved world's native devices are used: narrow reading stream, restrained SUIT hierarchy, simple rules, compact category links, real answer counts and light/dark role changes. No unrelated ornament or motion is needed for this task-oriented extension. The visible screens contain no banned eyebrow/kicker, glyph icon substitution, hard shadow, decorative gradient or fake physical material. A full ceiling/ship verdict is withheld because capture boundaries, the user's settled-font viewport and the remaining signature-flow states are not yet reviewable.

## material_fixes

1. Evidence / AC-2 and capture validity: after the local-browser setting allows the authorized surface, recapture the list screens with settled fonts and known full document bounds. Record requested size, actual layout/client width, image dimensions and main/search/count/focus bounding boxes; verify the apparent missing right inset and 15–16px discrepancy are capture/gutter effects or repair a demonstrated layout issue. Do not prescribe a source padding change from the current images alone. The filename/encoding mismatch is already resolved by the verified `.jpg` rename; preserve matching image formats in new captures.
2. User viewport: replace the provisional 341px Q&A image after `document.fonts.ready` and settled layout, then recheck full Korean titles, excerpt/count separation, search/button bounds and no horizontal overflow at that actual viewport. Its current `loading` receipt cannot close this check.
3. STORY / AC-3 and AC-4: exercise the native notice source/category form and confirm submitted GET/query/page behavior, then open a long Q&A detail at 320px and inspect existing answer/author/evaluation controls. These are missing observations, not a finding that current service/authorization behavior changed. Preserve current settings-gate failure as BLOCKED and keep full visual acceptance open until the observations and a valid full visual re-review exist.
4. Evidence / workflow: record this partial recovery alongside the original initialization failure; attach the final reviewed captures and resulting disposition to their actual source SHA. Existing 34 focused tests, eight source-level access states, full 309 tests/build/CI remain the separately scoped evidence above; none clears the outstanding visual boundary.

## keep

Keep the selected stream/category/count composition, self-hosted SUIT, complete Korean titles, three base colors and actual product permissions; do not change source spacing or weaken the capture gate to conceal an unresolved evidence boundary.

---

disposition: ship

Final visual recapture review — 2026-10-31 KST. Subject: `514acbbc072a878369b81e4b63ff3b3a6c2e7811`, base `2287b4041e081f43a61a8467d4075642580509bd`. The application, preview and tests remain identical to implementation `79e0d40a66134c4d524902aaf4a6f58091096683` (independent range diff exited 0). This follow-up supersedes the earlier visual evidence disposition while preserving both failed/provisional rounds above. Scope: Task #85's presentation and the explicitly observed synthetic GET journeys.

## persistence

- PASS: reread the task, selected-direction contract, current evidence and final capture manifest. PRODUCT.md, DESIGN.md and the design sidecar remain consistent with the approved three colors, SUIT and 760px campus feed. The earlier source/permission review and independently reproduced 34 focused tests/eight access-state SSR exercises remain applicable because implementation source is unchanged; the parent-recorded full 309 tests/build/CI are separate observations. No application tests were rerun for this evidence-only round.
- PASS: independently inspected all 23 acceptance JPEGs directly in `.impeccable/review/85/final/`: eight notice/Q&A top viewport samples at requested 1024/390/341/320; four lower list frames at 390/320; two dark frames; expanded/submitted notice filters; Q&A detail top/body/currentness-controls/answer-form at 320; empty, focus and signature-detail frames. Named top captures show the document top; deliberately scrolled frames show their named content. All required current-source areas are legible and valid.
- RESOLVED: the separate `diagnostic/` full-page/viewport comparison reproduces the earlier capture discrepancy. It is diagnostic evidence, not an acceptance image. Valid `fullPage:false` viewport frames include scrollbar and both insets; width and height scale together (390×844 → 375×811, 341×844 → 326×808, 320×844 → 305×805, 1024×844 → 1009×832). Before/after readings for all eight top frames are identical, with symmetric main padding (24px desktop/16px mobile), search/count bounds inside the main, equal body/client widths and no overflowing descendants. This clears the apparent right-edge defect without a speculative source change; the exact full-page API backend cause remains unestablished.
- PASS: independently parsed layout.json/interactions.json and asserted the eight stable layouts, loaded fonts/SUIT, bounded controls, notice GET values/page reset, Q&A category/query/detail URL, visible button-focus geometry and restored viewport. All 23 final files exist with JPEG bytes. The 341px Q&A now records `fontStatus=loaded` and `suitLoaded=true` before and after capture.
- The final manifest records recovered browser access and all missing journeys. This reviewer operated no browser and ran no detector. A read-only live remote-SHA attempt failed with a DNS/thread initialization error; cached origin/feat/85-campus-feed equals local HEAD514acbbc. The parent's final evidence checkpoint, remote confirmation and resulting-head CI remain workflow receipts rather than a visual finding.

## fidelity

| Salient element / promise | Final classification and evidence |
| --- | --- |
| THESIS / centered stream | match — desktop top frames show a bounded single reading stream; mobile top/lower frames retain clear grouping and complete titles. Verified geometry restores both insets. |
| TYPE | match — settled self-hosted SUIT, clear title/body/meta steps and Korean wrapping; all named narrow samples retain complete titles. Existing SUIT is explicitly retained by FORM instead of reproducing a different proposal typeface. |
| MATERIAL | match — plain reading fields, rules, joined search, compact outlined category links and a separate answer count. No decorative cards, fake material or shipping raster obligation was introduced. |
| GROUND | match — visible white/ink grounds follow the contract; dark samples swap paper/ink roles and retain red filled actions. Source tokens remain exactly #ffffff/#202124/#c8102e; image antialiasing/compression does not define additional UI tokens. |
| Shared navigation / FIRST VIEWPORT | match — brand, top destinations, section destinations, current heading and search remain visible. Writing entry is near the eligible heading, and the guest empty state keeps its participation guidance. |
| Question row / count | match — full title, category/attribution, two-line excerpt and aligned count column match the selected campus-feed topology. “답변 대기” distinguishes zero without inventing acceptance, accuracy or ranking. |
| Existing routes / control styling | adaptation — actual section destinations and account entry, red joined submits, 12px action corners and retained SUIT follow FIRST VIEWPORT, FORM, current service truth and DESIGN.md; the proposal is the approved composition reference rather than an authority to remove actual application navigation. |
| STORY / notice GET | match — at320, expanded source/category controls and apply action fit. Native submission from q=장학&page=2 yields q=장학&source=demo-campus&category=장학, removes page and retains visible values. Safe original links and distinct publication/first-observation semantics remain covered by unchanged source and the prior focused tests. |
| STORY / Q&A signature | match within synthetic scope — actual category→search retains q=파이썬 and category=courses, then opens /qna/demo-course. The preview intentionally returns the same scholarship detail fixture for every ID; this proves link/navigation and presentation, not production per-ID retrieval. It is a disclosed fixture limitation rather than a product regression. |
| Detail / existing controls | match —320 top/body frames show the full heading, wrapped unspaced URL, preserved line breaks and post-answer edit lock. Sorting, helpfulness, expanded independent currentness choices and answer input/form remain within both insets. No vote, acceptance or answer mutation was submitted. |
| Empty / focus / truth | match — empty search has a concrete message; focused search BUTTON has a complete visible outline and a right bound inside the content. Synthetic fixture labeling remains visible in lower/form frames. No fabricated feature or commercial claim appears. |

No missing, contradicted or added-without-approval salient element remains in this scoped matrix. The first-viewport memory test holds: visible campus navigation, joined search, compact categories and title/excerpt/count reading stream identify the selected direction.

## ceiling

Reached for the approved task-oriented extension: typography, spacing, rules, real counts and native controls carry the interface without unrelated ornament, card scaffolding or simulated material. All required device widths and the user's341px sample have valid evidence. No banned kicker, glyph-icon substitute, decorative gradient or hard offset shadow appears in the reviewed regions. The extension exemption still applies to the seed/QUALITY BAR/comp tournament; no missing tournament or raster asset is inferred.

## material_fixes

None remaining in Task #85's reviewed presentation scope.

- Prior fix1 resolved: valid viewport captures plus stable element geometry clear right-edge clipping and preserve matching JPEG filenames; diagnostic full-page files are excluded from acceptance.
- Prior fix2 resolved: the341px Q&A has settled SUIT before/after and readable title/count/search reflow.
- Prior fix3 resolved: native notice source/category GET and Q&A category→search→detail are observed;320 long-detail, expanded evaluation and answer form have current captures and no measured overflow. Fixture limitations remain explicit.
- Prior fix4 resolved for review evidence: the dated final manifest and machine-readable observations identify the actual source SHA, distinguish failed/partial/final rounds and record viewport restoration. The parent will record the ensuing commit/push/CI receipts. No new material regression was found in the recaptures.

This ship disposition covers the scoped synthetic presentation and observed GET flows. Live authentication/provider behavior, POSTs, production release and merge retain their separate authorization/verification boundaries.

## keep

Keep the approved campus stream, complete Korean titles, SUIT, three colors, encoded GET state, independent evaluation meanings and existing author/capability gates; retain the diagnostic and failed-review history so the valid viewport evidence remains distinguishable.
