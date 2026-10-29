# #71 readable UI evidence

- Base: `4075f13403cd3ad979a1f67571f8b9e7e93475da` (origin/main confirmed 2026-10-28).
- Scope: presentation only; B readability direction, independent A retained in the user's analysis artifacts.
- PASS: Node 24.11.1 / npm 11.6.2; `npm ci` installed the unchanged lockfile.
- Verified app/test tree: `4d1471b933fe8de9bb1f194d106118e8abc8a19b`.
- PASS: `npm run verify` in `DB_DRIVER=pglite`, `PGLITE_DATA=memory://`, no `DATABASE_URL`, `NEXT_TELEMETRY_DISABLED=1`: harness (33 task contracts), TypeScript, 290/290 tests and optimized Next build. Initial run found an AuthFrame foreground override regression; restoring the existing `--fg` fallback resolved it before this passing run.
- PASS: Impeccable 4.8.0 source detector, 28 changed TSX/CSS targets, no findings. No second scan; no rendered detector assertion.
- PASS (presentation scope): browser captures at 320/390/1440 and actual current 336px, no horizontal overflow in inspected feeds/Q&A/admin. Search/filter native GET retained values and produced matching/empty results; reset and keyboard focus worked; native information disclosure opened. 390px notice search top ~281px and first title ~557px, title font 16px; earlier deployed observation was search ~810px/first title ~951px, title 12px (different datasets; no performance claim).
- PASS (synthetic roles): questioner has accept controls; answer author has edit; guest has neither; authorized reviewer has no guest login/signup navigation; denied manager shows access guidance. Existing independent role/service tests passed; these captures do not prove authentication.
- Screenshots and detailed capture limits: ../../.impeccable/review/README.md. No raster art added to the product.
- NOT_RUN: Live login, proof viewing, uploads, approvals, reports, votes, mutations, all combinations of browser/role/content, and real authenticated journeys. Preview hooks render initial state only; build and existing unit tests cover compilation/contracts, not full hydration behavior.
- Baseline dependency risk: `npm audit` reports existing Next critical and transitive undici high advisories. No lockfile changes or automated upgrades in this UI task. Dependency remediation needs a separate scoped security update before release; this branch is for review only. Advisory metadata retained outside Git; no exploit verification or production access was performed.
- Local authenticated sessions, production data writes and deployment: NOT_RUN (outside this task).

## Commit-specific record

```yaml
recorded_at: 2026-10-28T23:20:50+09:00
subject_commit: 4d1471b933fe8de9bb1f194d106118e8abc8a19b
environment: Windows; Node 24.11.1; npm 11.6.2; pglite memory; no DATABASE_URL
check: V0-V2 and synthetic presentation V3
command: npm ci; npm run verify; bundled impeccable detect --json <28 changed src/app TSX/CSS>; node scripts/ui-preview.cjs
result: PASS
exit_code: 0
acceptance_criteria: [AC-1, AC-2, AC-3, AC-4, AC-5]
observed: Harness, typecheck, 290 tests and build passed; changed-source detector had no findings; native search/details and inspected roles fit 320/390/1440/current336 widths.
evidence: .impeccable/review/README.md; draft PR https://github.com/lgm645/aichive/pull/72
limitations: Synthetic V3 only; no live authenticated journey or mutation; independent finish review and final-head CI pending.
```

- Hosting observation: branch pushes triggered the repository's existing Vercel preview integration. No production deployment command or main merge was executed; the preview has not been used for database/authenticated verification.

## Post-review code verification

- Subject: `17ebd7123faad393458658ca867d2c293022c18e` (review correction app/test tree).
- PASS, exit 0: same safe `npm run verify`; harness/typecheck, **291/291 tests**, optimized build. An invalid documentation-only checkpoint State was corrected to the permitted lifecycle vocabulary before this passing run.
- PASS at scoped review verdict: the fresh reviewer scored all three material corrections resolved and returned `ship`; see ../../.impeccable/review/finish-review.md. This is a verdict on the named fixes only.
- PASS at presentation scope: updated 390px questioner/answerer/guest/profile and 320px Q&A captures confirm truthful evaluation hints and secondary logout. No detector rerun after corrections, per the finish workflow.
- NOT_RUN: full deployed/authenticated journey validation, real management mutations and production release. Baseline dependency advisories remain separate release follow-up work.

## Design-tool use

- Impeccable 4.8.0: loaded context/product/surface contract and Operate/craft guidance; inspected real browser captures in batches; ran one completed changed-source detector; fresh shipped finish reviewer and documenter used. No concept seed/comp was fabricated for the existing-system extension.
- UI UX Pro Max source snapshot `28b3b8dee8c976df4fa3e94aed4e092ad43fcb03`: read its skill and queried `text reflow`, `error summary validation`, and `nav hierarchy back behavior` in the UX domain with its bundled Python search. Applied content-driven height, readable wrapping and consistent native navigation/control guidance where compatible with this repo. Existing Gothic A1 and school-red identity took precedence over generic database recommendations; no dependency/framework/extra-skill install was added.

## Documentation and delivery

- PASS: fresh shipped documenter extracted actual CSS/source/captures into ../../DESIGN.md and ../../.impeccable/design.json. Local parse confirmed JSON schema v2, 35 color values, references and the 8 canonical sections in order. No further app/test edits after verified `17ebd71`; final commit adds documentation/evidence only.
- PASS: independent finish review and its scoped ship verdict are preserved in the review artifact. A/B historical analysis artifacts remain outside this branch and unchanged.
- Delivery: draft PR https://github.com/lgm645/aichive/pull/72, intentionally awaiting user design review. GitHub final-head CI is still pending at this evidence checkpoint; local verification is PASS and is separate from Linux CI. No merge/production-release claim.

## 2026-10-29 refinement (current work)

- Subject: `9d53abfbd78de24702b48ef2e5c8b3ca54b07a4f` plus explicit uncommitted UI refinement: charcoal/neutral tokens, fewer containers and tints, small control corners, Korean wrap roles, locally served SUIT 2.0.5, expanded synthetic preview and design-engineering analysis.
- PASS, exit 0: safe `npm run verify` (same Node24.11.1/npm11.6.2, pglite memory, DATABASE_URL unset, telemetry off), harness/typecheck/291 tests/optimized build. No package manifest/lockfile changes.
- PASS (source scope), exit 0: one completed Impeccable source scan of this iteration's changed TSX/CSS; findings `[]`. `--no-design-system` intentionally excluded the previous red/Gothic A1 document during its approved replacement. No rendered-browser detector or second scan.
- PASS (asset scope): SUIT2.0.5 official pinned binary matches Git blob `89d7e4c28fe8069a8110a79dc7ca3cd446745de9`, SHA256 `aa894a204d5a6fbae259dac6868d350cbd373a390caee0313f92946af741df23`, 624536 bytes; OFL notice included. Bundled Next fontkit parsed SUIT and comparison Pretendard metadata and checked the common mixed Korean sample. This is not a visual font comparison.
- PASS (source token calculation only): foreground/background semantic pairs in light/dark were calculated against text4.5/control3 thresholds. CSS token calculations do not establish composed/pixel contrast or all states.
- PASS (HTTP/SSR scope): expanded synthetic notices, Q&A list/new/detail, source subscriptions and admin preview routes returned200, main landmark present and no safe error fallback. Local font route returned200. This does not prove layout, hydration or interaction.
- BLOCKED: current rendered screenshot/reflow/font comparison. Browser tool returns `Local browser use is disabled in Work settings`; it still returned the same after the user reported enabling it and a fresh documented connection was attempted. Previous iteration's JPGs remain historical and are not current visual evidence. Never use their earlier ship verdict for this refinement.
- NOT_RUN: current320/390/1440/actual-width, text200%, spacing/fallback/dark/long-string visual matrices, fresh visual ship verdict, actual login/providers/POST/production. Source review and documentation can proceed independently.
- Full capability/font/engineering decisions and primary references: ../../docs/design/71-ui-engineering.md. No formal dual-agent critique invocation or automatic usability-score claim is made.

- Refinement app code checkpoint is now `35ba42892d0686bbd223c28c14ea4c0bfa5622f9`, confirmed remotely. Fresh reviewer caught a dark-mode skip-link white-on-light regression; changed text to `var(--bg)` on `var(--text)`, source pairs16.29/15.59. PASS, exit0: safe optimized build plus its TypeScript step after this single CSS correction. Existing291 tests remain associated with the pre-correction code; no broader test claim is fabricated.
- PASS (build asset scope only): `.next/static/media` contains the selected SUIT WOFF2 at624536 bytes after the real Next local-font build. Browser `document.fonts`/loading and actual rendered metrics remain NOT_RUN.
- Fresh finish reviewer disposition **recapture** is persisted in ../../.impeccable/review/refinement-review.md, with source-confirmed skip-link resolution separately recorded. It is not a ship verdict. Current next-step evidence boundary: ../../.impeccable/review/refinement/README.md.

- PASS (source documentation only): fresh shipped documenter updated DESIGN.md/JSONv2 to current charcoal/SUIT/4px/flat-section system, confirmed43 source color values, references, canonical8 sections and7 existing component snippets. No visual quality or font comparison claim is included.
- PASS (fixture safeguard): synthetic POST probe returned405; expanded preview never stores real data. Built Next WOFF2 SHA256 equals the pinned official SUIT asset.
- Final local documentation-only check: `npm run check:harness` and `git diff --check` required after sync. Final-head CI is independent and may be pending. Work is remotely recoverable for review; rendered finish remains BLOCKED by browser tool availability, with no merge or production release.

## 2026-10-29 rendered verification resumed

- Subject: b8c354f6ad7951a1278c42944eeabf84297639b3 plus globals.css skip-link and qna.module.css sort reflow fixes. Browser access now works; preceding BLOCKED record is historical.
- PASS (synthetic V3): in-app320/390/1440/default1280, light/dark, Korean/URL/newline stress, root200% text, spacing and fallback. Final loaded-font captures measured scrollWidth=clientWidth. Native Enter search, source/category GET retention, empty/reset, disclosure and keyboard focus observed; not live service/hydration tests.
- FAIL then repaired:200% text exposed fixed-distance hidden skip link and native Q&A sort intrinsic width. Own-height hiding/max width and shrinkable bounded controls corrected them; enlarged/focused captures repeated. Native Tab after skip Enter reached main's question-list link.
- PASS (real Next font only): optimized local4178 build, no provider configuration; generated suit loaded, Korean sample font check true, pinned WOFF2 in page assets. No authenticated behavior claim.
- PASS, exit0: safe npm run build including TypeScript after both CSS fixes; log outside Git.291 tests remain tied to35ba428, not this CSS-only correction. No detector repeat.
- PASS: b8c354f GitHub harness/types/tests/build CI, https://github.com/lgm645/aichive/actions/runs/40721247522/job/122932431996 . Later-head CI independently required.
- Inventory/limits: ../../.impeccable/review/refinement/README.md . Full fresh finish review pending. No live private account, POST, merge or production release.

## Current visual-review correction verification

- Subject:944ddf3ce4010d7ea3735c2c2956589a31e1d780 plus notices.module.css and Q&A presentation review fixes, with their exact recaptured evidence.
- Full fresh finish disposition was fix: enlarged notice search too narrow, vertically split pagination, category eyebrow above Q&A heading. Applied content-aware wrapping field/button, whole-control pagination and below-heading metadata in detail/list. Parent also replaced decorative evaluation-choice boundary with existing control-border.
- PASS at independent scoring: all three findings resolved, no correction regressions, disposition ship for scored fixes. Full review and scoring: ../../.impeccable/review/refinement-browser-review.md . Current visible panel528×650, content513/scroll513, separately captured.
- PASS, exit0: safe npm run verify after corrections; harness33contracts/52fixtures, typecheck,291/291 tests and optimized build. Node24.11.1/npm11.6.2/pglite memory/DATABASE_URL unset/telemetry off. Raw log outside Git at CreatorTemp/aichive-71-final-verify.txt.
- FAIL:944ddf3 GitHub run40726033836/job122949431585 ended during admin-operator.test.ts with native V8 Check failed: jit_page_->allocations_.erase(addr) == 1 and UnregisterWasmAllocation stack. Observed runtime crash, no assertion-level UI failure established; cause not diagnosed here. No backend/runtime/workflow edits in this UI scope. Final correction-head CI will run separately.
- No detector repeat, real account write, merge or production release. Final documentation parity and final-head CI remain to be confirmed.

- Current verified app/test source is checkpointed as cd49a1b808f11a3108ffb90867aa4505a1f54828 with no intervening application edits. Fresh shipped documenter synchronized DESIGN.md/JSONv2: same palette/type primitives, canonical8sections, actual9component snippets and exact narrative parity; historical blocked-render claim removed. Final metadata changes do not change application code. Final PR-head CI status is recorded by PR72 checks independently of this local record; draft remains for user design review.

## Service-application preflight —2026-10-29

- AUTHORIZED: user requested service application of the reviewed UI. This covers UI merge/deployment to the existing AICHIVE demo; not real account writes, migrations or new evidence-handling rollout.
- PASS: local/remote head de361f3620035d9f5e06541cdb903813b897ce4e, clean working tree before preflight documentation; main4075f134 unchanged, PR72 mergeable/CLEAN. Exact final-head harness/types/tests/build CI PASS at run40728278586/job122957943431; Vercel branch preview PASS.
- FAIL (release dependency prerequisite): fresh npm audit --omit=dev reports next16.3.8 critical and transitive undici7.29.1 high (two vulnerable package groups). Next advisories GHSA-2464-fhr4-w9xw, GHSA-p3m5-59mp-jv5r, GHSA-673q-mjm6-r5xr; undici advisories retained in the concise proposal. No new exploit or live probe was run. Existing vulnerability does not originate in the UI diff.
- PASS (read-only proposal): registry confirms next16.4.3 and undici7.30.1 support pinned Node24.11.1; cheerio accepts undici^7.19.0. npm audit fix --dry-run changed no tracked file. Automatic broad fix was not applied. Sampled application lacks use-cache/Server Action/next-image entry points; no assertion that all attack paths or hosting mitigations were verified.
- BLOCKED: bounded dependency remediation is outside UI contract and no security exception is accepted. Asked the user to approve specific patch/revalidation scope. Proposal in ../../docs/design/71-ui-engineering.md; no merge or deployment occurred.

## Approved security remediation —2026-10-29

- AUTHORIZED: user explicitly requested security patch, revalidation and application together with UI. Contract extended before package/test changes; no further merge/deploy approval outstanding for this scope.
- Subject:2c41f92f0fa15de2fa8986b89748909fc76806b7 plus bounded package/lockfile/runtime-fixture/documentation diff.
- PASS: only Next16.3.8→16.4.3 and its matching @next env/SWC binaries, plus transitive undici7.29.1→7.30.1 changed versions. No React/Supabase/collector package upgrade, override or schema/handler/permission change. Clean npm ci --include=dev succeeded on Node24.11.1/npm11.6.2.
- PASS, exit0: fresh full npm audit and npm audit --omit=dev both report0 info/low/moderate/high/critical. These are dependency snapshot findings, not an application security certification. Logs outside Git.
- PASS, exit0: node tests/runtime/next-response-lifecycle.mjs on Next16.4.3, actual Q&A GET transpiled without handler-body changes and four explicit synthetic feature-import substitutes. Normal/404/failed completion/disconnect cases pass; held preparation does not execute after early, completion fires once, relevant private/no-store/nosniff headers retained, expected successful payload bytes match. Failed completion remains active in its synthetic object. No provider/DB/CDN proof is inferred.
- FAIL history: first runtime probe printed all four assertions PASS but exited -1073740791 during synchronous generated-directory shutdown cleanup. Removed the exit-time recursive cleanup; rerun passed with exit0, owned server exit observed, then exact generated directories safely removed using native PowerShell after resolving containment. No application workaround was introduced.
- Pending: full safe verification on patched app, exact-head CI and approved existing-alias merge/deployment verification. No live private writes/migration/credential changes or scraping.

- PASS, exit0 on038ed7e24d966d11af3b2a0d3d81a372758ff7ba app tree: safe npm run verify, harness33contracts/52fixtures, TypeScript,291/291tests and optimized Next16.4.3 build. Node24.11.1/npm11.6.2, DB_DRIVER=pglite/PGLITE_DATA=memory://, DATABASE_URL unset, telemetry off. No post-check app edits. Next's sharp resolves0.35.5, matching the upstream image advisory workaround; no security exception accepted.
- PASS source review: since2c41f92 only approved package/lock versions, isolated runtime fixture and documentation changed. Existing image GET bytes, SQL/migration inventory, role gates, credentials, source adapters and scheduler pins are unchanged. Remaining release receipts are attached to PR72 and linked here rather than fabricated before deployment. Final-head CI remains separate from local PASS.

## First service release and observed reset repair

- RELEASE_PASS: final PR72 head00efe6d63c3d85d7b6d26cecb06af47713ebdc81 passed GitHub quality run40796105622/job123193369441 and preview. User-authorized squash merge79f840c50bc39953983ef07dc5215cf5dec9cccc has an identical file tree; Vercel deployment https://vercel.com/aaa124/aichive/3awBbbLAEwbGHGct15QgnfvtdPiR succeeded. Main quality run40797048905 also passed. Branch retained; no Issue closure or private write.
- PASS public rendered scope: actual alias shows shared three-item header, readable notice rows/search and loaded SUIT. Public 장학 search matched33rows; source application/empty recovery/50row reset, public notice detail and Q&A navigation observed. In-app390px/root16/SUIT loaded and scrollWidth=clientWidth375 (scrollbar present), valid screenshot. Initial Chrome responsive captures were clipped or timed out and were replaced using in-app evidence; no malformed capture is a visual PASS.
- FAIL retained: actual soft-navigation reset returned URL /notices/all and50rows, but uncontrolled select still held knu-haksa. Static SSR/initial-state preview did not catch this hydrated behavior. No backend or stored filter changed.
- Correction: key only the native search form by committed path/source/category/q so a new URL filter state remounts uncontrolled fields. Existing native GET names/values/page reset, CSS, data and permissions are unchanged.
- PASS actual hydrated synthetic Next16.4.3: extended runtime fixture imports the real NoticeSearch. Applied 장학/demo-source/학사, Link reset cleared all3fields and closed filters; browser Back restored all3 committed values and Forward cleared them again. Native form and React Link, not a rewritten initial-state fixture. Four response lifecycle cases also passed before the held fixture server. Captures/limits: ../../.impeccable/review/release/README.md.
- Pending: full hotfix quality/CI and focused follow-up PR merge/deployment, then repeat actual alias reset. No new mutation, auth/provider or CDN claim.

## Final focused release receipts

- PASS, exit0 on354a1077dc38db227511405e28e9d88c741890ef app tree: safe full verify (harness/typecheck/291tests/build). GitHub exact-head quality run40798258003/job123199901876 and Vercel preview PASS. Only production application change since79f840c is the native notice form key; no appearance/GET/service/permission changes.
- RELEASE_PASS: PR73 merged at b925578656d8de0590399c766e0ea0f636074394; git diff354a107→origin/main exit0 confirms identical file tree. Vercel production https://vercel.com/aaa124/aichive/Gnu5GAAv5gdtLrsYgRC5r6J9qYAs SUCCESS. Existing alias served corrected behavior.
- PASS actual public hydrated GET/Link/history: applied 수업/knu-haksa/학사; reset URL /notices/all, all3fields empty, filters closed,50rows restored; Back restored3values and Forward cleared them/restored50rows. Exact observations in ../../.impeccable/review/release/service-reset-proof.json . No live POST/mutation.
- PASS actual final in-app rendered viewports320/390/1440: root16/SUIT loaded, scrollWidth=clientWidth305/375/1425 respectively. Final visible app panel353×619 captured from document top. Details/Q&A public navigation was separately observed. No fake totals or private state were inserted.
- Final main CI40798857534 is a separate post-merge check; its observed result is added to the PR73 release receipt. All branches retained, Issue71 left open for the maintainer; no credential/DB/role/migration/collector or notice_all operation performed.

- PASS final deployed-main quality: b925578656d8de0590399c766e0ea0f636074394, GitHub run40798857534/job123201832378 completed success (harness/types/tests/build), independently of exact PR-head run40798258003. PR73 body includes the release receipt. Current task marked complete for the approved existing-service UI/security rollout only. This final recovery checkpoint adds evidence/metadata, not deployed application code.
