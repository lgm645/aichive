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
