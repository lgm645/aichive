# Impeccable journey refinement

[Task contract](../../harness/tasks/119-impeccable-journeys.md)

## Verified starting facts

PR #118 provides the latest existing UI and 41-route inventory. Preserve its typography, mobile navigation, drafts, return-path handling and safe account entry. The active collector checkout contains unrelated edits. PRODUCT.md, DESIGN.md and canonical product/security rules own scope and constraints.

## Approach

1. Pin upstream and inspect command/reference/runtime/detector structure. Reuse Operate/Read refinement guidance; exclude decorative redesign, installers/hooks and live injection.
2. Review all page sources through shared navigation, reading, form and permission patterns. Apply defects at their narrowest shared level; explicitly map preserved surfaces.
3. Verify changed behaviors with deterministic tests and existing synthetic preview servers. Inspect narrow/desktop/dark/enlarged text and keyboard feedback; never connect fixtures to hosted Auth/DB/mail.
4. Run npm ci and safe verify; run the installed detector once on the changed markup. Independently review the original stacked diff and push the scoped checkpoints.
5. The user selected a combined review after comparing both PRs. Keep #118's existing commits, fix resend navigation, email feedback and accessible state on the #120 branch, and verify the new changes with focused tests and isolated browser observations.
6. Retarget #120 to main, review the complete range and confirm the final PR head and its CI. Keep #118 as the first-pass reference.

## Risks and recovery

Shared form changes affect many roles; preserve synchronous duplicate-submit lock, input values, server freshness and native POST fallback. Confirmation must keep original submitter and revalidate. Navigation changes must use existing returnPath validation. No dependencies or data changes. Revert scoped commits for rollback; merge and deployment remain separate decisions.
