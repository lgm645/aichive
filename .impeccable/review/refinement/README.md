# Current rendered refinement evidence — 2026-10-29 KST

Subject:944ddf3ce4010d7ea3735c2c2956589a31e1d780 plus the review correction diff in notices.module.css, qna/page.tsx, qna/[id]/page.tsx and qna.module.css. Relevant search/Q&A/expanded/evaluation captures were overwritten after these corrections; unaffected account/admin captures remain from944ddf3. Historical parent-folder JPGs are the first red/Gothic iteration, not evidence for this refinement.

Browser access is restored. Final captures use the in-app browser with root16px, network-idle font loading and measured CSS viewports. An initial external Chrome attempt inherited zoom80% and root12px; it is excluded. All temporary viewport overrides were reset. JPEG files are actual browser screenshots; no generated mockups or shipping product art.

## Capture inventory

- notices-desktop.jpg, notices-dark-desktop.jpg:1440×1000 CSS viewport; complete light/dark feed.
- notices-mobile.jpg:390×844; notices-320.jpg:320×800. Korean titles, search and source/date metadata.
- notices-user-1280.jpg: observed hidden default in-app1280×720 (content1265px with scrollbar). notices-user-528.jpg: actual visible Codex panel528×650 (content513px with scrollbar), scrollWidth=clientWidth=513. notices-preview-viewport.jpg shows its first viewport. Neither is the historical336px panel.
- notices-filter-320.jpg, notices-empty-320.jpg: native GET filter application and empty recovery. Source/category remain in GET when query changes; reset returns four fixture rows. Enter search returned one matching row.
- search-focused-320.jpg, skip-focused-dark.jpg: keyboard focus. Search field/button measured about49px high. Skip Enter changed hash/scroll, and the following native Tab reached main's 질문 목록 link rather than the header.
- qna-questioner-mobile.jpg, qna-answerer-mobile.jpg, qna-guest-mobile.jpg:390×844; questioner has acceptance, answerer has edit/self-rating limitation, guest has reading/login guidance and no author actions.
- qna-evaluation-mobile.jpg, qna-evaluation-dark-mobile.jpg: native disclosure open at390px, counts/meaning/eligible choices. qna-dark-mobile.jpg is its closed state.
- profile-mobile.jpg, admin-mobile.jpg, reviewer-mobile.jpg, moderation-mobile.jpg, sanctions-mobile.jpg, denied-mobile.jpg:390×844 role examples. admin-320.jpg:320×800.
- qna-list-mobile.jpg, qna-new-mobile.jpg, sources-mobile.jpg:390×844 list, composition form and subscriptions; no submission.
- notices-long-320.jpg, qna-long-320.jpg: long unspaced Korean and URL/identifier wrap; authored newlines remain.
- qna-text200-320.jpg, notices-text200-320.jpg: root32px in320×800 viewport; text enlargement, not browser200% zoom. Final loaded-font measurements scrollWidth=clientWidth=320. qna-text200-sort-focus.jpg shows corrected select/focused apply. skip-focused-text200.jpg shows visible keyboard-only skip action.
- qna-spacing-320.jpg: user spacing override. qna-fallback-320.jpg: selected face unavailable, system fallback readable.
- notices-error-dark-320.jpg: existing invalid_input alert; preview query, no failed real write implied.
- font-suit-mobile.jpg, font-pretendard-mobile.jpg: matched320×800 comparison, both loaded. Suit retained; qualitative comparison, no user preference/speed claim. Pretendard stays outside product.
- next-build-font-mobile.jpg, next-font-proof.json: actual optimized Next build on4178 at390px; generated suit family/document.fonts loaded/sample check true, pinned WOFF2 observed under /_next/static/media. Auth deliberately unavailable; no login/database proof.
- observations.json: final named-capture DOM/font observations; last observation wins. Early loading/width observations are superseded by final network-idle measurements.

## Repairs and boundaries

Fixed-distance top:-100px leaked the skip link at200% text; hide by its own height and bound width. Native Q&A sort label/select retained intrinsic minimum width; constrain both flex item and select. Enlarged captures and native focus checks confirm corrections.

qna-text200-320-before-skip-fix.jpg is retained FAIL evidence, not a current required capture. Earlier ../refinement-review.md recapture is historical. Full fresh review in ../refinement-browser-review.md found three material issues; correction scoring resolved all three with no regressions, final disposition ship covers the scored fixes. Enlarged search and pagination viewport close views are notices-text200-search.jpg and notices-text200-pagination.jpg.

detector.json is the existing once-only source scan, no findings; token-contrast.json is source calculation only. No second detector for these fixes. Safe npm run verify after all review corrections passed harness/typecheck/291 tests/build. b8c354f CI passed;944ddf3 CI failed inside Node24.11.1 native V8/Wasm allocation check during admin-operator.test.ts (not an application assertion). Final correction-head CI remains independently required; no runtime/dependency/workflow change was made here.

The4177 preview uses actual TSX/CSS with synthetic roles and read-only services. It proves composition/native GET/details/focus, not React hydration, server authorization or authenticated mutations. No real approval, rating, report, upload, login, merge or production release.
