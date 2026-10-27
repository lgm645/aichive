# Task #60: Terminal notice feed UI

## Contract

- Issue: https://github.com/lgm645/aichive/issues/60
- Product requirement/decision: User request on 2026-10-27 KST to apply the existing https://notice-all-h7ls.vercel.app/ KNU terminal appearance to AICHIVE first, limited to the public and personal notice feeds; docs/product/SPEC.md notice browsing contract remains unchanged.
- Outcome: AICHIVE notice feeds use a compact, accessible KNU terminal-style table and command-style GET filters while preserving existing working read routes, subscriptions and account-gated behavior.
- Base commit: 799c2d385cab57317c62e6e17ad1bd1164f4b859
- Dependencies: existing src/app/designs.css datatable styles and existing notice read DTO/publicFeed/myFeed contracts; no schema or service changes.
- Allowed modification areas: src/app/notices/layout.tsx, feed-view.tsx, notices.module.css, new src/app/notices/terminal-feed.tsx, terminal-overrides.css, tests/app/notice-terminal.test.ts, tests/app/entry-flow.test.ts, this task and evidence.
- Forbidden modification areas: notice_all repository, notice database/migrations, Supabase roles/grants/RLS, scheduled collectors, Auth/verification/Q&A/admin, global navigation/layout, deployed site, Issue #32, PR #35 and PR #59.
- Non-goals: a redesign of Q&A or account pages, live total/views metrics not in the DTO, new refresh/scrape jobs, changing member access or making write API requests, automatic deployment or merge.
- Acceptance criteria:
  - AC-1: public and personal notice feeds show black/teal KNU terminal identity, compact date/source/category/title/attachment table, and scoped desktop/mobile styling.
  - AC-2: GET search and source/category filters, previous/next pagination and link destinations remain functional; no stale query-page number is forced on filter submit.
  - AC-3: page counts accurately represent visible notices/categories, never claim unavailable database-wide totals or view counts; KST time and attachment/fixed data remain faithful.
  - AC-4: keyboard focus, semantic heading/table/column labels and safe original links are present; empty and guest states remain usable.
  - AC-5: tests and exact-head harness, typecheck, unit, and build pass in CI, followed by review; changes remain a draft PR pending human approval.
- Required verification: npm run check:harness; npm run typecheck; npm test; npm run build; exact PR head GitHub Actions; read-only review of existing public and personal feed paths and mobile styling.
- Approval boundaries: User requested UI implementation but not an automatic production deployment, main merge, DB action, account/test writes, or scraper run; those require separately scoped decisions.
- ExecPlan: none
- Evidence: ../evidence/60-terminal-notice-ui.md

## Checkpoint

- State: implementing
- Branch: fix/60-terminal-notice-ui
- Last remote checkpoint SHA: 2da6ce3ec2b0b5ff6ecd44c1f7691fa73c121771
- Last verified commit SHA: none
- Last completed milestone: first-head harness and typecheck PASS; isolated existing test loader fixed after new import broke mock dependencies; shared notice metadata title corrected.
- Next exact action: inspect revised exact-head CI, resolve failures and record evidence; request independent review, keep Draft PR #61 unmerged.
- Blockers: none for source implementation; production visual verification requires a preview/deployment approval.
- Checks still required: revised harness, typecheck, tests, build, exact-head CI, independent UI/security regression review, responsive preview observation; preview currently Vercel-login protected.

## Implementation discoveries

- The original terminal datatable CSS already exists as src/app/designs.css, so no duplicate stylesheet or changes in the notice_all repository are required.
- The AICHIVE Notice DTO exposes title/category/source/date/fixed/attachment but not views or global result total. The terminal header describes visible page counts instead.
- Search source/category and pagination are existing read-only query parameters. Keeping a GET form avoids introducing new API mutations.

- The first CI run exposed an unmodified test VM dependency map that required an explicit inert terminal-feed stub in the failure-path test; functionality itself was not implicated.
