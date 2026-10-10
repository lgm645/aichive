# Q&A information currentness and accuracy

[Task #23](../../harness/tasks/23-qna-currentness.md) owns delivery scope/checkpoints; [evidence](../../harness/evidence/23-qna-currentness.md) owns observed checks. [SPEC D-09](../product/SPEC.md#d-09--정보-현재성정확성-평가) owns product meaning and the approved B timestamp policy.

## Data and authorization

Forward migrations 033–034 add independent `qna_private.currentness_events` and `currentness_state`. A state points to the latest immutable event for one actor/answer/revision, including cancelled state. Counts come from these states. The three values are `valid`, `changed`, `inaccurate`; cancellation is NULL.

`set_qna_currentness` derives the existing writer identity, locks its account/verification/restriction state, then the parent question with KEY SHARE and answer with SHARE. It checks ownership, current revision and the actor's expected optimistic token. Edits use the existing conflicting answer lock; concurrent eligibility changes use existing writer locks. Same-state no-op/exact replay returns the same token without inserting an event, while stale tokens and ABA conflict.

RLS is enabled with no client table grants. SECURITY DEFINER RPCs have an empty explicit search_path. Internal event/actor IDs and event chains stay private; an independent random state token is returned only on the authenticated requesting actor's bounded personal-state path. Public answer/accepted/revision/history DTOs contain only the `currentness` aggregate. `get_my_qna_currentness` allows at most 21 distinct answers (20 rows plus the accepted pin), derives the active account and exposes no other actor's state. Normal actions use the request-scoped user client.

Legitimate active evaluations and selection times survive withdrawal through the existing stable archive account and restrictive foreign keys. Existing unknown voter-only Auth cleanup can remain pending until a trusted archive disposition exists; this feature does not add an attribution resolver or retention period.

## Approved B dates

Each status count is its number of active selections on the revision. Each status's recent time is the maximum `occurred_at` of events currently selected by those actors. Switch/cancel recalculates the previous status; zero active selections produces NULL and hides the recent date.

First/last changed report times independently use min/max `occurred_at` across all events whose new value is `changed`. Those dates survive switch/cancel. A cancellation event, same-state no-op or replay is not a new report. UI presents `현재 평가 현황` and `변경 제보 이력` separately with KST dates and explains that report times are not actual school rule change dates.

Every actual persisted edit creates a new revision with zero/NULL aggregate; normalized identical saves keep the existing revision and dates. Historical content/evidence/evaluations/dates remain readable. Public historical views never offer mutation controls. Acceptance/accepted revision, helpfulness/ranking, visibility and moderation are independent.

## Verification and recovery

Use pinned `npm ci` and the [safe workflow](WORKFLOW.md) for `npm run verify`, `npm run check:harness -- --fixtures`, full and production audits. The ordinary tests use PGlite memory with a synthetic auth schema; they are not provider or concurrency evidence.

After starting the repository's dedicated loopback Supabase with the pinned CLI and applying migrations forward without a reset:

```text
npm run test:qna:currentness
npm run test:qna:currentness:migrations
npm run test:qna:currentness:http
npm run test:qna:currentness:browser
```

HTTP/Edge require the production localhost:3100 app provisioned with generated local-stack keys in memory. Browser verification uses a disposable headless installed Edge/profile and ignored synthetic screenshots at 390px/320px. Adjacent Q&A/revision/acceptance/helpfulness/Auth/Verification/Notice suites remain separate.

Recovery allocates independent, allowlisted `aichive_issue23_<random>_{apply,restore,history}` scratch databases on the guarded local PostgreSQL container. It applies populated 001–032, injects failure into each 033+ transaction, checks snapshots/definitions/ledger, retries canonical SQL and repeats via the CLI ledger. Pre-feature and post-feature pg_dump/pg_restore-forward preserve populated prior tables and the complete D-09 chain/state/date summaries. Cleanup removes only owned generated fixtures/scratch databases and transactionally re-enables immutable guards; the existing development database and backups remain intact.

Deployment, production migration, independent review, PR creation/merge, Issue closure and branch deletion are separate authorization stages.
