# Task #62: fail-closed staging write QA target preflight

## Contract

- Issue: https://github.com/lgm645/aichive/issues/62
- Product requirement/decision: First-MVP read/write journey in SPEC D-01 and the isolated synthetic verification boundaries in `docs/development/WRITE_FLOW_VERIFICATION_PLAN.md`.
- Outcome: An offline command rejects unintended QA targets and produces a fixed safe status before any future write QA runner; deterministic tests prove refusal of known production targets and malformed/mismatched inputs.
- Base commit: e7dd35e7d27ac48aba2e0c273eeee2e8aa66ec44
- Dependencies: Node/tsx already installed, existing staging-only plan #58.
- Allowed modification areas: `src/qa/write-target.ts`, `scripts/write-qa-preflight.ts`, `tests/app/write-qa-target.test.ts`, `package.json` (scripts only), `docs/development/WRITE_FLOW_VERIFICATION_PLAN.md` (preflight subsection only), this task and linked evidence.
- Forbidden modification areas: All schema/migrations/RLS/SQL/credentials, application routes, production/staging databases, collector/adapters/schedules, `notice_all`, Issue #32/PR #35, dependency versions and lockfile.
- Non-goals: Provisioning a staging environment, validating real account ownership, running any HTTP/browser/SQL write, actual source collection, admin mutations, deployment, merge, changing operational secrets or altering previously approved policies.
- Acceptance criteria:
  - AC-1: Explicit staging mode, declared exact app origin and host, non-production Supabase ref/URL, exact commit SHA, unique synthetic run ID, owner approval reference and finite operation scope are mandatory.
  - AC-2: Known AICHIVE and `notice_all` production hosts and AICHIVE production project ref fail even when a fake allowlist entry is provided.
  - AC-3: URL credentials/path/query/fragment, mismatched ref/host, malformed SHA, invalid run ID, unknown write operation and missing/duplicate scope fail closed without input echo.
  - AC-4: Offline fixture with an exact declared staging target passes and CLI emits only fixed output, never credentials.
  - AC-5: All changed-file tests, harness, typecheck, full tests and build pass on exact PR head without real DB/network.
- Required verification: `DB_DRIVER=pglite PGLITE_DATA=memory:// DATABASE_URL='' NEXT_TELEMETRY_DISABLED=1 npm run verify`, plus explicit `node --import tsx --test tests/app/write-qa-target.test.ts`; GitHub CI and diff review with no production access.
- Approval boundaries: Code, tests, docs and Draft PR allowed by current implementation request. Merge and any later QA target setup, credentials/accounts or write execution require separate explicit authorization. A passing preflight never proves operator approval.
- ExecPlan: none (small bounded offline guard)
- Evidence: ../evidence/62-write-qa-target-preflight.md

## Checkpoint

- State: implementing
- Branch: chore/62-write-qa-target-preflight
- Last remote checkpoint SHA: 38ecaf3a3e3d391972d92c7c3e2c93f6043b193c (fetched and confirmed PR head)
- Last verified commit SHA: 38ecaf3a3e3d391972d92c7c3e2c93f6043b193c (CI #40449760735 PASS; resumed review nevertheless found the AC-3 normalization gap below)
- Last completed milestone: Reviewed full PR range; reproduced normalized-path acceptance, repaired original-input validation and added CLI success coverage; focused 10-test suite PASS. Full local verification running.
- Next exact action: Record full safe verification outcome, push the scoped regression repair, confirm exact remote SHA and final-head CI; publish review evidence and retain explicit merge gate.
- Blockers: No live write tests permitted; staging instance and owner approval are not provisioned.
- Checks still required: completion of local safe `npm run verify`, repair-head CI and final diff review; authorized staging tests separately.

## Implementation discoveries

- 2026-10-27: Production application `aichive-eight.vercel.app`, prior `notice_all` `notice-all-h7ls.vercel.app`, and AICHIVE project reference `hxxlyxcgkioadpqzdgnj` are reserved refusal targets for the guard.
- 2026-10-27: PR #59 added a synthetic staging write matrix but **performed zero** write-path verification. This task only prepares safe target selection.
- 2026-10-27: URL parser normalization hid forbidden paths and empty delimiters from the original checks. Canonical-origin equality now validates the supplied declaration itself; the guard still proves only offline input consistency.
