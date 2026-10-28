# #71 presentation evidence

Synthetic, read-only preview of the real TSX components/CSS via `node scripts/ui-preview.cjs`. No provider sessions, private records, live POSTs or backend authorization validation. Fixture chrome is below the product and explicitly says synthetic / cannot save. React client hooks render initial state only; native GET, details, keyboard navigation and responsive CSS were exercised in the browser.

Final capture set (2026-10-28 KST):
- `notices-desktop.jpg`: 1440px, default light, complete feed.
- `notices-mobile.jpg`: 390px, default light, complete feed; keyboard search button focus visible.
- `notices-320.jpg`: 320px feed, no horizontal overflow.
- `notices-dark-desktop.jpg`: 1440px; preview forces the app's existing dark media query, without changing operating-system settings.
- `notices-empty-320.jpg`: native GET search produces no matches, with reset/source recovery.
- `qna-questioner-mobile.jpg`, `qna-answerer-mobile.jpg`, `qna-guest-mobile.jpg`: 390px role presentation; `qna-evaluation-open.jpg` shows native disclosure open.
- `qna-320.jpg`, `admin-320.jpg`: 320px.
- `admin-mobile.jpg`, `reviewer-mobile.jpg`, `moderation-mobile.jpg`, `sanctions-mobile.jpg`, `denied-mobile.jpg`, `profile-mobile.jpg`: 390px.
- `admin-actual.jpg`: actual current browser content width 336px (321px excluding scrollbar), no overflow. The app panel changed during the session; earlier observed actual width was 1203px.
- `role-metrics.json`: observed 390px DOM widths/role control presence; `detector.json`: one completed source scan, 28 changed TSX/CSS targets, no findings. Initial `.cmd` multi-argument invocation produced no scan output; direct bundled engine invocation produced this result.

Browsers return JPEG bytes; files use the matching extension. No shipping raster art was added. These captures document presentation only and do not claim live account journey coverage.
