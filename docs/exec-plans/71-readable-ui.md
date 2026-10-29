# Readable UI implementation plan

Contract: [Task #71](../../harness/tasks/71-readable-ui.md). Base: 4075f13403cd3ad979a1f67571f8b9e7e93475da.

The approved B brief prioritizes clean Korean reading, mobile search and consistency across normal/author/management surfaces. The existing red brand and self-hosted Korean font provide the incumbent product vocabulary. Extend that vocabulary to notices and normalize controls; do not invent a new identity or revisit A/B selection.

## Milestones

1. Capture confirmed product context, approved direction and focused UI UX Pro Max references; preserve A separately.
2. Establish shared shell/navigation/form/feedback tokens and a responsive notice list. Preserve existing services, GET contracts and original-link/date semantics.
3. Align Q&A/account/management presentation and clarify existing conditional author/admin actions without changing mutation handlers or backend policies.
4. Add meaningful GET/role/state regressions and a local synthetic read-only visual fixture server. Fixtures are development-only and never become application routes or live data.
5. Run safe harness/typecheck/tests/build. Inspect mobile/desktop and relevant role/state examples in two batched visual rounds, then run detector once and obtain the skill's fresh finish review.
6. Apply review fixes, document the actual system, checkpoint exact code/evidence, push and open a draft PR. No merge or deployment.

## Verification and risk boundaries

Use Node from .node-version and npm ci. Set DB_DRIVER=pglite, PGLITE_DATA=memory://, clear DATABASE_URL and disable Next telemetry. No scraper, production credentials, proof reads, live POSTs or database changes. Synthetic snapshots prove presentation and native interactions only; they do not prove deployed authenticated behavior or server authorization.

Shared classes must not unintentionally alter rich text, evidence images, hidden fields or policy gates. Keep static global navigation session-independent; use existing server-confirmed contexts for management links. Preserve frontend input names and hidden freshness fields.

Rollback is the task branch/PR; the primary checkout and deployed site remain unchanged. A material policy, dependency or architectural need returns to a concrete proposal before implementation.

## Outcome

Milestones 1–6 completed for the reviewable implementation: shared presentation, readable feed, role-aware Q&A/management, isolated synthetic preview, local safe checks, reviewed fixes and actual system documentation. Independent correction verdict scored all three findings resolved. Required user review and final-head CI remain visible on draft PR #72; authenticated writes, merge and production release have not been performed. Existing Vercel integration generated automatic branch previews on push.

## 2026-10-29 refinement

User approved applying less generic visual treatment and Korean typography recommendations. Keep Issue/branch/PR #71/#72; preserve first iteration at 9d53abf. Evaluate both tools' capabilities and six font candidates, then use distillation, native-control hierarchy, word-aware wrapping and accessible monochrome semantics. Source assets are pinned and licensed; package manifests and backend remain unchanged. Expand synthetic fixtures to Q&A list/forms and notice source views, stress long mixed-language content and text enlargement, then safe checks and a fresh finish/documentation pass. Document rejected generic generator output rather than mechanically applying a marketing layout to an archive.

Applied and safely built at35ba428, followed by the source-reviewed skip-link correction and current-source design documentation. Full291-test verification passed; later CSS correction build/typecheck passed. Fresh finish disposition is recapture because current browser captures are unavailable. The user reported enabling browser use; a new connection still returned local-use disabled. Implementation is preserved as a draft; required rendered comparison and final visual verdict remain unfinished until the tool is available. Do not treat previous JPGs or the earlier iteration's ship verdict as current evidence.

Browser access subsequently resumed at the user's request. Current320/390/1440, default1280 and actual visible528px captures replace the missing evidence; Korean/URL/newline, text200%, spacing/fallback, light/dark, roles and native search/details/focus were checked. Real optimized Next font delivery was inspected separately. Two parent-found reflow defects and three full-review findings were corrected and recaptured. Independent scoring returned ship for the named fixes with no regressions. Full safe harness/typecheck/291tests/build passed on the current correction tree, checkpointed atcd49a1b. Post-finish documentation synchronization is complete; final PR-head CI remains a separate check. Live authentication/mutations, merge and production release remain outside scope.944ddf3 CI had a native V8/Wasm crash; it is retained as observed failure rather than hidden by local success.

## Approved service application completed —2026-10-29

User subsequently approved security patches, revalidation and deployment with the UI. Bounded Next16.4.3/undici7.30.1 update, audit0, full local quality and actual Next/Q&A response-composition checks passed. PR72 merged/deployed at79f840c. Real hydrated service checking then exposed stale native select values after Link reset; keyed only the search form by committed filter identity and verified an actual synthetic Next import, Back/Forward and full quality. PR73 merged/deployed atb925578, identical to tested354a107. Exact PR and final main CI40798857534 passed. Actual alias now clears all3fields/restores50rows and preserves history correctly; final320/390/1440/root16/SUIT captures show no horizontal overflow. Final proof and release receipts are linked in Evidence71/PR73. Scope completion does not claim a new full Production launch, authenticated write validation or hosted vault/CDN recertification. No DB/permission/credential/collector/notice_all changes, Issue closure or branch deletion occurred.
