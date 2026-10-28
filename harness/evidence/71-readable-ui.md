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
recorded_at: 2026-10-28T23:20:00+09:00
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
