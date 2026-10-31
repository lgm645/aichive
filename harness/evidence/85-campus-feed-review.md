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
