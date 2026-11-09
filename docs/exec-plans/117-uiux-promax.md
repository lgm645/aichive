# UI UX Pro Max application plan

[Task contract](../../harness/tasks/117-uiux-promax.md)

## Starting facts and boundaries

Remote main 71594c9 includes #115's 41-route journey improvements. PRODUCT.md, DESIGN.md, docs/product/SPEC.md and existing code own behavior and brand. Existing isolated scripts/ui-preview.cjs and scripts/ui-journey-preview.cjs render source components with synthetic data; no hosted writes are permitted. The original collector checkout remains untouched.

## Approach and milestones

1. Inspect pinned upstream skill, BM25 search/data/design-system flow, CLI and bundled skills. Query observable outcomes and the detected Next.js stack. Write concise reusable guidance and a route map, rejecting generic or incompatible recommendations.
2. Inspect rendered baseline plus shared typography/navigation/forms, feeds, account/operator screens and timetable. Improve concrete defects through shared primitives first, then surface-specific controls; preserve the approved three-base-color SUIT system.
3. Exercise changed interactions in deterministic fixtures; run npm ci, safe npm run verify and mobile/desktop/dark/enlarged-text/keyboard browser observations. Run the requested mechanical detector once after UI changes.
4. Review complete diff against fetched main and acceptance criteria in a fresh context. Fix relevant findings, checkpoint/push confirmed SHA and create Draft PR with exact evidence and limitations.

## Risks and recovery

Shared CSS can affect all page families; inspect narrow screens, wrapping, form controls and dark mode together. Do not replace server authority with UI behavior. Never execute upstream installers or asset generators merely to use its reference data. Preserve previous form/draft/return-path contracts. Rollback is scoped commit revert; no schema or hosted changes are involved. Merge and deployment are separate user decisions.
