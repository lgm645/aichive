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
