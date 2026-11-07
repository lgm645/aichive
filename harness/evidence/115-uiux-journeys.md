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
