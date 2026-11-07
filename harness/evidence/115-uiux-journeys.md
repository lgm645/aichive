# Evidence #115: UI/UX journeys

Base: 0a4b056317ce20d1c45619352779f2081dfd2fa8. Implementation evidence will record exact tested commits and actual observations. Existing historical audit observations are design inputs, not post-change PASS.

- Preflight: PASS — original unrelated dirty checkout identified; clean latest-main review checkout reused; branch fix/115-uiux-journeys.
- npm ci: PASS — installed97 pinned packages; initial sandbox attempt failed with npm exit-handler error; retry with network access succeeded. No dependency/lockfile changes.
- Automated acceptance: NOT_RUN — implementation underway.
- Browser acceptance: NOT_RUN — implementation underway; production mutation is outside scope.


- Typecheck during implementation: PASS — latest observed tsc exit0 before subsequent small form/auth edits; not a final-head result.

## Implementation checkpoint after c6b8204 (uncommitted scoped UI diff)

- PASS — Typecheck exit0 after draft-scope, search recovery and confirmation focus changes.
- FAIL — First safe verify: harness/typecheck passed; tests 373/378. Repaired stale VM auth dependency and expected return-path URLs, and updated the intentionally changed search-before-refresh assertion. Collector socket test was blocked by sandbox EACCES on local loopback; rerun requires loopback access. A later focused run found an extra literal color in shadow; replaced it with existing-token color-mix.
- PASS — Hydrated local synthetic form: final confirmation received focus; cancel retained the textarea and masked input; fixture POST counter stayed0 before confirmation. Double-submit pending lock observed. No real account, DB or provider used. Final result and draft journeys still pending.
- NOT_RUN — Hosted account/provider/image proof and real notification permission flows are outside this isolated verification.

## Review checkpoint after 41e9c6 (scoped uncommitted diff)

- PASS — Focused app/signup/mail tests 84/84 before final redirect-envelope additions.
- FAIL — Safe full verify on 41e9c6: 379/381 tests passed; a fixture supplied an empty personal catalog, and the login regression expected the wrong existing safe error code. Both corrected. Loopback cancellation test passed with local socket access. Build did not run after test failure.
- PASS — Synthetic hydrated browser: 390px core course list and search; 320px document width equals client width (305 CSS px excluding scrollbar); add/conflict feedback; internal leave/cancel/focus; guest draft offered after simulated member switch with0 selected until explicit restore; restore produced1 course/3 credits and a simulated409 retained it. Question menu round trip offered explicit restore; title/body/category restored; duplicate submit showed pending. No actual account or provider used.
- PASS — Static detector on changed UI files:0 primary findings,12 advisories; every advisory line exists verbatim in base main. They concern existing legacy typography/radii/backdrop values. No new source waiver or design-system rewrite. Source scan is not a rendered accessibility conformance result.
- PASS — Route inventory:41 page.tsx files;41 now carry page-specific metadata. Baseline full route/action coverage is retained in docs/exec-plans/115-uiux-audit.md.
- NOT_RUN — Independent fresh-context review and hosted role/provider/permission workflows. Draft PR remains the review boundary.
