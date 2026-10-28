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
