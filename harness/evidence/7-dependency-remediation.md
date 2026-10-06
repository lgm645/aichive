# Evidence #7: Dependency remediation

Current phase: REMOTE_CHECKPOINT_CONFIRMED at 40aaa3466ab72501bd5ed21b86be327cbf995ef6, before this Task/Evidence-only confirmation update. Fresh audits show A. BLOCKING = 0; application checks map to the identical committed manifests. Preserve the baseline FAIL and probe/candidate failures below. Current branch refs own any newer metadata head; separate fresh-context review and feature preparation remain pending. No Auth/Profile implementation has started.

## Fresh baseline and precondition

- recorded_at: 2026-10-07T01:36:22+09:00
- subject_commit: f68acfe6cc376da031d35413227bbc616b6d7767
- environment: Windows; Node 24.11.1; npm 11.6.2; read-only dependency/GitHub preflight, no production DB or scraping
- check: Main and completed closeout precondition
- command: git status --porcelain=v1; git branch --show-current; git rev-parse HEAD main origin/main; git ls-remote origin refs/heads/main; git rev-list --left-right --count main...origin/main; git diff --cached --name-only; git ls-files --others --exclude-standard; authenticated read-only GitHub PR #6 / Issue #5 / main reference lookup
- result: PASS
- exit_code: 0
- acceptance_criteria: [AC-1]
- observed: main/local/tracking/actual main equal the subject SHA; ahead/behind 0/0; worktree clean, index empty and no untracked files; PR #6 MERGED and Issue #5 CLOSED(completed). Issue #7 subsequently created and fix/7-dependency-remediation created at this base following the explicit human prefix choice.
- evidence: https://github.com/lgm645/aichive/issues/7
- limitations: No release/deployment or application validation claimed.

### Audit baseline

- recorded_at: 2026-10-07T01:36:22+09:00
- subject_commit: f68acfe6cc376da031d35413227bbc616b6d7767
- environment: Windows; Node 24.11.1; npm 11.6.2; npm registry audit, no scraping/DB access
- check: Fresh full and production dependency audits plus installed graph
- command: npm audit --json; npm audit --omit=dev --json; npm ls next sharp undici cheerio react react-dom --all --json; npm ls source-map-js postcss --all --json
- result: FAIL
- exit_code: 1 (both audit commands; focused npm ls commands returned 0)
- acceptance_criteria: [AC-2, AC-3, AC-4]
- observed: Both audit modes report Critical 1 / High 3 affected packages, 4 packages and 16 advisories total. Locked/installed next 16.3.2, sharp 0.35.3, undici 7.29.0 and source-map-js 1.2.1 agree. A: Next Windows RCE; other findings B based on unused image generation/input, WebSocket/BalancedPool/interceptor and untrusted source-map paths. These are current fresh observations on this main, not historical audit reuse.
- evidence: Advisory table below; concise observed audit counts only.
- limitations: Version/applicability triage; no exploit reproduction, deployment exposure proof, or Node bundled-fetch security audit. Baseline installed tree previously reports @emnapi/runtime and @img/sharp-wasm32 as extraneous; clean-install outcome remains NOT_RUN.

| Package | Dependency path | Classification | Installed/locked | Minimum complete target |
| --- | --- | --- | --- | --- |
| next | direct | runtime, A | 16.3.2 | 16.3.6 |
| sharp | next -> sharp | optional runtime, B | 0.35.3 | 0.35.5 |
| undici | cheerio -> undici | production transitive, B | 7.29.0 | 7.29.1 |
| source-map-js | next -> postcss -> source-map-js | production transitive, build tooling, B | 1.2.1 | 1.2.2 |

| Package | Fresh advisory | Severity | Baseline triage |
| --- | --- | --- | --- |
| next | [GHSA-p293-qw3h-jr36](https://github.com/advisories/GHSA-p293-qw3h-jr36) | critical | A: BLOCKING |
| next | [GHSA-2xp9-vwfh-vxw4](https://github.com/advisories/GHSA-2xp9-vwfh-vxw4) | critical | B: NON-BLOCKING BUT SHOULD FIX |
| next | [GHSA-vcvr-r3jv-pc5j](https://github.com/advisories/GHSA-vcvr-r3jv-pc5j) | critical | B: NON-BLOCKING BUT SHOULD FIX |
| sharp | [GHSA-rgj7-g3m4-5g8c](https://github.com/advisories/GHSA-rgj7-g3m4-5g8c) | high | B: NON-BLOCKING BUT SHOULD FIX |
| sharp | [GHSA-wq5f-xc86-pv6w](https://github.com/advisories/GHSA-wq5f-xc86-pv6w) | high | B: NON-BLOCKING BUT SHOULD FIX |
| source-map-js | [GHSA-68fv-2mgg-jv7q](https://github.com/advisories/GHSA-68fv-2mgg-jv7q) | high | B: NON-BLOCKING BUT SHOULD FIX |
| undici | [GHSA-3wwx-pv8p-q78v](https://github.com/advisories/GHSA-3wwx-pv8p-q78v) | moderate | B: NON-BLOCKING BUT SHOULD FIX |
| undici | [GHSA-pmjh-fq2x-6v4x](https://github.com/advisories/GHSA-pmjh-fq2x-6v4x) | moderate | B: NON-BLOCKING BUT SHOULD FIX |
| undici | [GHSA-r53p-7pc4-xj5r](https://github.com/advisories/GHSA-r53p-7pc4-xj5r) | low | B: NON-BLOCKING BUT SHOULD FIX |
| undici | [GHSA-rfgv-xxqx-mfg5](https://github.com/advisories/GHSA-rfgv-xxqx-mfg5) | high | B: NON-BLOCKING BUT SHOULD FIX |
| undici | [GHSA-3xpg-4rpp-hhhm](https://github.com/advisories/GHSA-3xpg-4rpp-hhhm) | moderate | B: NON-BLOCKING BUT SHOULD FIX |
| undici | [GHSA-2jfj-6hjv-fm6j](https://github.com/advisories/GHSA-2jfj-6hjv-fm6j) | moderate | B: NON-BLOCKING BUT SHOULD FIX |
| undici | [GHSA-2gqq-gqf2-x968](https://github.com/advisories/GHSA-2gqq-gqf2-x968) | low | B: NON-BLOCKING BUT SHOULD FIX |
| undici | [GHSA-w293-vg96-wgc3](https://github.com/advisories/GHSA-w293-vg96-wgc3) | high | B: NON-BLOCKING BUT SHOULD FIX |
| undici | [GHSA-8436-99hf-9mmv](https://github.com/advisories/GHSA-8436-99hf-9mmv) | low | B: NON-BLOCKING BUT SHOULD FIX |
| undici | [GHSA-rx4f-c7p8-82vq](https://github.com/advisories/GHSA-rx4f-c7p8-82vq) | moderate | B: NON-BLOCKING BUT SHOULD FIX |

## Initial NOT_RUN checkpoint (historical planning snapshot)

- npm ci / clean-tree reproducibility: NOT_RUN.
- Patched installed versions and extraneous disposition: NOT_RUN.
- Post-remediation full/production audits: NOT_RUN.
- Typecheck / existing tests including in-memory DB integration / production build: NOT_RUN.
- Lint: NOT_RUN; no lint script exists in package.json.
- Separate integration command: NOT_RUN; no separate script exists; existing npm test contains in-memory DB integration.
- Harness / 52 fixtures / scoped diff / native and isolated runtime smoke: NOT_RUN.
- Remote checkpoint / separate fresh-context review: NOT_RUN.

Use the [Task Contract](../tasks/7-dependency-remediation.md) and [workflow](../../docs/development/WORKFLOW.md). Preserve this observed baseline FAIL when appending later results.


## Resolution and diagnostic history

- recorded_at: 2026-10-07T01:46:49+09:00
- subject_commit: f68acfe6cc376da031d35413227bbc616b6d7767 plus this Task's uncommitted four-file remediation candidate
- environment: Windows; Node 24.11.1; npm 11.6.2; no production access
- check: Exact minimal package resolution and rejected wider candidate
- command: npm install next@16.3.6 --save-prefix='^' --package-lock-only --ignore-scripts --no-audit --no-fund; npm update undici source-map-js --package-lock-only --ignore-scripts --no-audit --no-fund; inline Node exact-target assertion
- result: FAIL (intermediate wider candidate rejected); PASS (corrected candidate below)
- exit_code: 1 for the exact-target assertion against undici 7.30.0; npm resolution commands themselves returned 0
- acceptance_criteria: [AC-2, AC-6]
- observed: Next resolved to 16.3.6 and sharp to 0.35.5. The targeted transitive update selected undici 7.30.0, so the guard rejected it before npm ci. npm install --prefix <isolated temporary directory> undici@7.29.1 --package-lock-only --ignore-scripts --no-audit --no-fund --save-exact generated the exact registry lock entry, which replaced only node_modules/undici in the repository lockfile. The temporary helper files were removed under a path guard. No repository direct transitive dependency or override was added.
- evidence: Final candidate guard, npm ci and installed versions below.
- limitations: Re-running a broad npm update can choose a later minor; npm ci consumes the reviewed locked versions. The temporary-prefix resolution is explicitly recorded rather than described as a plain successful npm update.

### Probe repairs

- recorded_at: 2026-10-07T01:46:49+09:00
- subject_commit: f68acfe6cc376da031d35413227bbc616b6d7767 plus the same uncommitted candidate; no application/config repair
- environment: Windows; Node 24.11.1
- check: Diagnostic wrapper failures, preserved for reproducibility
- command: Inline Node installed-version/native probe; inline owned-next-start smoke wrapper
- result: FAIL (initial attempts); PASS (corrected wrappers)
- exit_code: 1 initially; 0 after wrapper correction
- acceptance_criteria: [AC-3, AC-5]
- observed: require('sharp/package.json') is blocked by package exports; reading the installed manifest through fs fixed the inspection. The first runtime smoke completed its HTTP assertions, but cleanup wrongly treated exitCode=null after signal termination as a live process. Checking both exitCode and signalCode fixed cleanup verification; the complete smoke then returned 0 and confirmed the owned process stopped.
- evidence: Corrected native and runtime observations below.
- limitations: These were verification-wrapper failures; no patched application code was changed to make the probes pass.

## Verified candidate

- recorded_at: 2026-10-07T01:46:49+09:00
- subject_commit: f68acfe6cc376da031d35413227bbc616b6d7767 plus package.json, package-lock.json, harness/tasks/7-dependency-remediation.md and harness/evidence/7-dependency-remediation.md uncommitted candidate; application/package checks apply to the exact manifest fingerprints below
- environment: Windows x64; Node 24.11.1; npm 11.6.2; DB_DRIVER=pglite, PGLITE_DATA=memory://, DATABASE_URL unset for install/typecheck/tests/build/harness, empty for the isolated start child, NEXT_TELEMETRY_DISABLED=1
- check: Patch remediation, reproducible installation, security revalidation and application regression
- command: Commands in the matrix below, plus inline Node semantic manifest/lock comparisons and exact Git path checks
- result: PASS
- exit_code: 0 for each executed final command/probe
- acceptance_criteria: [AC-2, AC-3, AC-4, AC-5, AC-6]
- observed: All four installed versions match the lock targets. Both audit modes return zero findings; all sixteen baseline advisories are now C: RESOLVED, with A=0/B=0. Only the Next manifest security floor, the scoped lock entries and matching native artifacts changed; no application/config/policy/schema changes.
- evidence: Command matrix, triage, fingerprints and limitations below.
- limitations: Local author-session verification only; no fresh-context review, CI/deployed check, penetration test, full feed page/XML smoke, extra integration suite or production connectivity. Node's bundled global fetch is not audited by npm package remediation.

| Check | Exact command/probe | Result | Exit / observation |
| --- | --- | --- | --- |
| Clean installation | npm ci --no-audit --no-fund | PASS | 0; 61 packages installed; manifests unchanged |
| Focused installed graph | npm ls next sharp undici source-map-js --all --json | PASS | 0; next 16.3.6, sharp 0.35.5, undici 7.29.1, source-map-js 1.2.2 match lock |
| Full installed tree | npm ls --all --json; npm explain @emnapi/runtime @img/sharp-wasm32 --json | PASS with limitation | 0; two optional fallback entries remain labeled extraneous |
| Full audit | npm audit --json | PASS | 0; total/info/low/moderate/high/critical all 0 |
| Production audit | npm audit --omit=dev --json | PASS | 0; total/info/low/moderate/high/critical all 0 |
| Typecheck | npm run typecheck | PASS | 0 |
| Application/in-memory DB tests | npm test | PASS | 0; 7 passed, 0 failed/skipped |
| Production build | npm run build | PASS | 0; Next 16.3.6 Turbopack, all five expected route entries generated on Windows |
| Harness | npm run check:harness | PASS | 0; 4 contracts, 52 deterministic fixtures |
| Explicit fixtures | npm run check:harness -- --fixtures | PASS | 0; all 52 actual PASS fixture lines observed |
| Native image processing | Inline Node sharp({create:{width:2,height:2,channels:4,background:'#ffffff'}}).png().toBuffer({resolveWithObject:true}) | PASS | 0; synthetic PNG 92 bytes; sharp 0.35.5, heif 1.23.5, rsvg 2.63.2 |
| Isolated runtime | node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port <ephemeral>; parent loopback GET /api/refresh and GET /issue7-smoke-nonexistent; owned process termination | PASS | 0; GET status 200 with lastRefreshMs=null/remainingSec=0/canRefresh=true; unknown route 404; process stopped |
| Lint | No lint script in package.json | NOT_RUN | null; no new lint setup introduced |
| Separate integration command | No separate integration script exists | NOT_RUN | null; existing npm test includes in-memory DB integration |
| Source/feed/deployment smoke | No scraper, POST refresh, feed schema seeding or deployed requests executed | NOT_RUN | null; out of scope |
| Scope / whitespace | Inline Node base/current comparisons; git diff --check | PASS | 0; exact four-file scope, empty index before staging |

### Versions and final triage

| Package | Before | After installed/locked | Final disposition |
| --- | --- | --- | --- |
| next | 16.3.2 | 16.3.6 | C: all 3 observed advisories RESOLVED, including the Windows RCE A blocker |
| sharp | 0.35.3 | 0.35.5 | C: both observed advisories RESOLVED |
| undici | 7.29.0 | 7.29.1 | C: all 10 observed advisories RESOLVED |
| source-map-js | 1.2.1 | 1.2.2 | C: observed indexed-map DoS RESOLVED |

The four changes are patch versions within existing parent constraints. package.json changes only next from ^16.3.2 to ^16.3.6. The lock changes 40 entries: root metadata; the four target packages; matching @next/env / @next/swc-*; and @img/sharp-* / libvips artifacts. Every other lock entry is semantically unchanged, including unrelated runtime/dev packages. No direct sharp/undici/source-map-js dependency, override, major upgrade or compatibility source/config change is present.

Exact tested on-disk manifest SHA-256:
- package.json: bbb052d8ae5c01e56628dda18ac8b13fd364c50ec6ddffa81038607323f5fdf2
- package-lock.json: 29bbb473c081897e9db90a6251466bb57e9f91d9590d7b6c50c01cffdb5aec20

### Extraneous disposition

Clean npm ci did not remove the npm ls labels:
- @img/sharp-wasm32: now 0.35.5, optional lock entry matches installation.
- @emnapi/runtime: 1.11.3, optional lock entry matches installation; npm explain identifies it as the wasm fallback's dependency.

There are no invalid/missing target-version reports. The Windows native sharp-win32-x64 0.35.5 and SWC 16.3.6 resolve successfully. The two disconnected optional-package labels remain an installation limitation for review; they are not additional audit findings, do not leave the Next blocker unresolved, and were not manually deleted to present an extraneous-free PASS.

## Original pre-commit checkpoint (historical)

The verified candidate is ready for final record/scope validation and the authorized scoped commit/push. This record does not contain its own future commit SHA. Main remains at the base; Issue #7 is open; fresh-context review and Auth/Profile feature preparation remain pending.

## Confirmed remediation checkpoint

- recorded_at: 2026-10-07T01:51:05+09:00
- subject_commit: 40aaa3466ab72501bd5ed21b86be327cbf995ef6
- environment: Windows; Node 24.11.1; npm 11.6.2; safe-memory candidate checks above, Git checkpoint verification only here
- check: Final staged scope/record verification, committed snapshot mapping, push and actual remote confirmation
- command: npm run check:harness; npm run check:harness -- --fixtures; git diff --cached --check; explicit four-path git add; git commit -m 'fix: remediate blocking dependency vulnerabilities'; inline Node committed-manifest/scope guard; git push -u origin fix/7-dependency-remediation; git rev-parse HEAD; git rev-parse @{upstream}; git ls-remote origin refs/heads/fix/7-dependency-remediation; git status --porcelain=v1
- result: PASS
- exit_code: 0 for the successful final sequence
- acceptance_criteria: [AC-6, AC-7]
- observed: Exactly package.json, package-lock.json, Task #7 and Evidence #7 were committed. Empty index was confirmed before staging; all staged blobs matched the verified worktree after LF normalization. Final staged harness/52 fixtures and whitespace PASS. Commit/package fingerprints map the preceding candidate application checks to the identical committed package content. Push completed and local/tracking/actual remote all equaled 40aaa3466ab72501bd5ed21b86be327cbf995ef6; worktree clean and index empty.
- evidence: Authoritative branch https://github.com/lgm645/aichive/tree/fix/7-dependency-remediation
- limitations: Application checks ran on the fingerprinted candidate before commit, not as a new post-commit application suite; committed content identity was verified. Fresh-context review, CI, PR/merge and deployment remain NOT_RUN. A later Task/Evidence-only confirmation commit is newer metadata, not new application behavior.

### Final pre-commit whitespace repair

The first staged whitespace gate rejected an extra blank line at EOF in the newly created Task #7 (pre-commit orchestration FAIL, exit 1). It stopped before any commit. New-record EOFs were normalized and both harness modes/52 fixtures, exact staged scope/blob equality and staged whitespace were rechecked successfully before 40aaa3466ab72501bd5ed21b86be327cbf995ef6. No package/source change was involved; the baseline audit FAIL and other dated observations remain preserved.

### Confirmation update boundary

This follow-up changes only Task #7 checkpoint metadata and Evidence #7's current phase/appended confirmation. package.json, package-lock.json, source/config/schema, product policy and all previous Issue records stay unchanged. Its own resulting SHA cannot be known within this record; the actual branch head and final reported local/tracking/remote SHA are authoritative. Its scoped harness/fixture/whitespace verification must pass before it is committed and pushed.

Next exact action: fresh-context independent review of dependency remediation
