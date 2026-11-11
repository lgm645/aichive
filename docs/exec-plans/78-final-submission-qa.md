# Final-submission QA preparation

[Task #78](../../harness/tasks/78-final-submission-qa.md) owns scope and acceptance.

## Verified starting facts

Current main is 9b334c897ca1a22151c3c14489d8b26f41a64c17. Existing tests/auth/integration/local-stack.ts validates generated stack identity and fixed loopback API54321/DB54322/mail54324. Existing tests supply synthetic accounts, evidence images, notice data and owner-scoped cleanup. The dirty primary checkout is unrelated.

## Ordered work

Continuation on released runtime 2287b404 (2026-10-29): reconcile the original 165 IDs into FINAL_SUBMISSION_QA.md and mirror the user's artifact; correct N18 first. Restart only the already-owned cleaned QA81 stack after config/hash checks, run uncovered existing provider/HTTP/race tests serially, then CUA browser checks against disposable fixtures. Check scheduled workflow records read-only. Keep full UI criteria pending when only API evidence exists. Physical-phone/unaided-human observations remain explicit human gates. PPT, report, video, rehearsal and sending are deferred by the user and do not block the present service-QA work. Update Draft PR #80 with current results instead of opening a duplicate.

1. Install locked dependencies in the dedicated worktree. Run safe npm run verify with no hosted variables.
2. Generate a new ignored config/migration copy with an existing notice schema bootstrap and unchanged current forward migrations. Start only owned local services, with no remote link and telemetry off.
3. Read status privately into process memory, enforce localIntegrationTarget, confirm fresh counts and start the built app on localhost3100. Never print status secrets.
4. Run existing provider/HTTP fixtures and capture concise results. Reuse synthetic roles for browser journeys where needed; CUA is the browser interaction path. Read-only public hosted observations are separate.
5. Deliver only necessary human steps: one unused, owned real mailbox for signup delivery, and existing admin login when needed. Synthetic role accounts do not require human email accounts.
6. Record exact results and unresolved browser/human/operational items, then scoped commit/push and confirm remote SHA.

## Recovery and boundaries

Fresh generated identities prevent collision with preserved volumes. Do not reset another stack or run stop --all. Failed startup is inspected with bounded safe codes; credentials and raw logs remain out of outputs. Stop only owned processes/stack when no longer needed; preserve test archive records or dispose only the explicitly owned local fixture. No hosted substitution on local failure. Defects requiring app/schema changes use separate scoped work.

## Approach notes

Docker had to be started. Its named pipe requires host execution outside the filesystem sandbox. Local Mailpit captures test email; it does not establish hosted SMTP delivery.

## Execution checkpoint

Safe quality verification passed (295 tests and build). The fresh stack has 50 ledger versions with unchanged migrations. Windows reserves3100, so only the generated stack's callback configuration and app listener use localhost13100. Sixteen existing integration suites passed; notice provider/HTTP assertions fail against current approved contracts and are tracked in #79. Account instructions and evidence are in Draft PR #80. Continue with its task checkpoint; do not infer browser or hosted-mail acceptance from local results.

Authenticated browser follow-through is recorded separately in Evidence #78: human ordinary/admin login handoffs completed; hosted pages read only; synthetic local writes covered core interaction/reviewer paths and were cleaned. The viewport override was reset. No additional real account is needed. Retain #79 failures and unselected-test/review limits when assessing final acceptance.

## Reconciled continuation

Current26 actual integration suites pass; both old #79 notice assertions were repaired by merged #81 and re-run. The original165 IDs are mapped in FINAL_SUBMISSION_QA.md with151 PASS/two scheduled-event blockers/12 separate submission-stage rows. Later CUA established actual360/390 widths; human phone/200%/dark confirmations are separate evidence. Controlled local failure/retry/proof/profile edge cases and interrupted-fixture recovery are recorded in Evidence78. Both local fixture groups are clean; stop only owned listeners/stack and preserve volumes. Continue the task checkpoint for the final documentation SHA/CI and genuine new-pin schedule observation; avoid restarting already passing suites without a new concern.
