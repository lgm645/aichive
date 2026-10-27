# Task #55: One-time eleven-source notice collection

## Contract

- Issue: https://github.com/lgm645/aichive/issues/55
- Product requirement/decision: docs/product/SPEC.md (D-12/D-13); user request on 2026-10-27 KST for all eleven registered sources; user attests permission for list metadata on all sources, independently unverified.
- Outcome: one manual, bounded, diagnostic-first run fetches one list page from each of the eleven configured sources into isolated AICHIVE Supabase and displays the results through existing web views.
- Base commit: 350c04ed2f8842c12b7066cb1d261c09cd9da5f5
- Dependencies: successful live knu-haksa run #40356320386, existing scoped collector credential and role, migrations through 20261026114145.
- Allowed modification areas: new forward SQL migration, migration hash manifest, new scripts/collect-all-once.ts, new .github/workflows/notice-all-once.yml, new tests/scraper/notice-batch.test.ts, this task and evidence; a narrowly required extension of scripts/collect-haksa.ts only if proven necessary.
- Forbidden modification areas: original migrations, src/sources/config/adapters, existing manual haksa workflow, automatic scrape.yml activation, web/Auth/Q&A/admin, notice_all, Issue #32 and PR #35.
- Non-goals: scheduled scraping, full pagination/backfill, bypassing redirects or blocked source access, automatic site-policy permission decisions, enabling a privileged DATABASE_URL for web code.
- Acceptance criteria:
  - AC-1: existing collector role remains constrained to known eleven sources by RLS, with no user/private table access, DELETE or source_id/ID mutation and last_refresh-only app_meta access.
  - AC-2: strict exact SHA/main/first run, user policy attestation, existing masked Secret, role identity and DB checks precede all fetches; diagnostic_only defaults true, generates no source requests/writes.
  - AC-3: eleven exact registered first-list URLs, GET-only, no redirects, maximum three HTTP attempts per URL and thirty-three overall, conservative per-host pacing; no arbitrary or detail URLs.
  - AC-4: memory fixture verifies policy/denials, repeated notice IDs and first_seen_at preservation, bounded HTTP and partial-source failure reporting. Harness/typecheck/unit/build and independent review are required.
  - AC-5: after CI/review, apply Hosted migration separately, verify role/rows baseline, dispatch one intentional batch only; do not rerun failed jobs automatically, record each source success/failure and public UI. Restore temporary role NOLOGIN and remove Secret when no longer needed.
- Required verification: PGlite memory, DATABASE_URL blank; npm run verify and focused no-network collector tests; exact-head CI, fresh-context review and read-only Hosted verification.
- Approval boundaries: user authorized all-source collection and represented permission on 2026-10-27; production application/secret changes remain constrained by safety and verified CI. Any new unanticipated source block, permission conflict, risky credential expansion or unrelated change is STOP.
- ExecPlan: docs/exec-plans/55-all-source-once.md
- Evidence: ../evidence/55-all-source-once.md

## Checkpoint

- State: blocked
- Branch: feat/55-all-source-once
- Last remote checkpoint SHA: a783acd58f5f344cbdd9b767a11a8b771e66d24f (final reviewed PR #56 head); merged main 799c2d385cab57317c62e6e17ad1bd1164f4b859 independently confirmed.
- Last verified commit SHA: 799c2d385cab57317c62e6e17ad1bd1164f4b859 (main CI #40426743129, diagnostic #40427336808 and live batch #40428811645 PASS).
- Last completed milestone: final-head CI and independent review passed; exact-main diagnostic and one live batch succeeded. Eleven sources, 160 new and 174 total notices; all eleven deployed source counts agree. Temporary collector NOLOGIN, password cleared and sessions zero.
- Next exact action: finish already authorized temporary Secret deletion and verify absence through Task #57; then complete user-controlled personal-feed acceptance without rerunning collection.
- Blockers: browser access is disabled in Work settings; user authorized deletion and is enabling access. Authenticated deployed acceptance needs a user-identified test session. Missing pre-run fingerprints leave full content preservation NOT_VERIFIED.
- Checks still required: temporary repository Secret absence; authenticated personal-feed observation; Task #57 documentation CI/review. Historical Medium AC-2 FAIL remains in evidence with its repair and later PASS.

## Implementation discoveries

- The original dedicated role has seven source-scoped policies; to collect the remaining ten, an additive restricted policy extension is required. All 11 source metadata rows are active.
- The legacy scrape.yml is scheduled in code but disabled manually in GitHub, and uses a generic DATABASE_URL Secret. It must remain disabled and must not be used for this operation.
- All existing adapters fetch only the first list page by default; no detail-page HTTP fetch is necessary. The prior collector uses explicit exact-main SHA and role attestation.
