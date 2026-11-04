# Task #97: Mobile board and my page layout

## Contract

- Issue: https://github.com/lgm645/aichive/issues/97
- Product requirement/decision: Use familiar Everytime and Naver Knowledge iN navigation, list, and action patterns. The user selected phone-first layout.
- Outcome: Notices and questions reach readable list rows sooner. Question and answer actions are easy to find. My page puts frequent destinations ahead of account settings.
- Base commit: 1d2a3519268a652e3bed5f76ede4d4fa6e650d37
- Dependencies: Existing page routes, access state, forms and campus feed design system.
- Allowed modification areas: Notice, Q&A and account presentation components and CSS, existing synthetic preview, scoped verification and task/design records.
- Forbidden modification areas: Provider credentials, service/data logic, schema, moderation and membership rules, real accounts or production mutations, notices collector and unrelated routes.
- Non-goals: Copying third-party assets, inventing counts or actions, new functionality or policy.
- Acceptance criteria:
  - AC-1: Notice navigation, search/filter and a compact first row are easy to reach on a phone. Source, date provenance and original links stay discoverable.
  - AC-2: Q&A has a clear question action, scannable results and a visible answer-writing entry for eligible members. Existing search, sorting, history and access states remain usable.
  - AC-3: My page groups existing identity, verification, activity and account settings. Existing permission checks and form contracts apply.
  - AC-4: Representative synthetic pages render with no horizontal overflow at 320px, a typical phone width and desktop. Required CI passes for the reviewable change.
- Required verification: Synthetic browser preview and responsive interaction check, Impeccable detector, required harness CI with memory PGlite.
- Approval boundaries: User authorized phone-first implementation and reviewable changes. Merge and Production deployment are separate.
- ExecPlan: none
- Evidence: ../evidence/97-mobile-board-layout.md

## Checkpoint

- State: implementing
- Branch: feat/97-mobile-board-layout
- Last remote checkpoint SHA: 680c78fabec43b179242cd2689f6a6bd6a23e9c4
- Last verified commit SHA: bc5ffa46d39faea56ee360ee886233e87f4beb64 (synthetic browser, focused tests and detector)
- Last completed milestone: Reconciled the readable UI test fixtures with the icon imports and answer navigation. All 28 focused checks passed locally.
- Next exact action: Inspect required CI on the updated PR #98 head and mark ready when it passes.
- Blockers: None.
- Checks still required: Required PR CI.

## Implementation discoveries

- The previous 390px synthetic layout began notice rows at 669px and question rows at 574px. Collection controls, explanatory text and repeated headings preceded the lists.
- The supplied mobile references use a profile with common destinations at the top, lists that lead with the title, and answer controls beside the answer count or just above the thread. The implementation adapts those placements to the existing AICHIVE actions and state.
