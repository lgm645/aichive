# Issue #28 ExecPlan — member warnings, activity restriction and appeals

## Purpose and sources

Implement Stage A only, linked to ../Task through ../../harness/tasks/28-account-sanctions.md, with exact human-approved policy at https://github.com/lgm645/aichive/issues/28 and parent https://github.com/lgm645/aichive/issues/27. Stage B root/capability governance is Issue #29, excluded here. Read AGENTS, SPEC D-01/D-05/D-06/D-07/D-17, WORKFLOW, database/security rules before code.

## Verified starting facts

main 78bf0c589be065482b1e260c872d132a96a3b2f9, feature branch feat/28-account-sanctions. Migrations 001–040 exist and cannot be modified. auth_private.accounts, operational_restrictions(restricted Boolean) and account_capabilities exist. Q&A writer and report gates read restriction. Issue #25 provides user-report context without account-sanction power; its content-only recourse must survive restriction.

## Technical approach — implemented and verified below

- Use a dedicated account_sanction_manager capability, never generic admin or existing qna_moderator; deny privileged operation if account is withdrawn/restricted or the specific capability is revoked. Do not create or grant real privileged accounts in a running environment.
- Derive ordinary target from a trusted report-context/referral mapping; do not expose a general member/email/proof search or allow client-supplied subject truth. If the appropriate narrow referral boundary cannot be built without leaking moderator private details, STOP for approval of the minimal contract.
- Keep operational_restrictions.restricted as canonical enforcement bit. Use new 041+ private tables/functions for versioned warning/retraction, restriction/release and appeal with an immutable evidence trail; bounded subject-visible reason distinct from internal note. No timer/auto-expiry, no automatic restrictions and no mutation of Q&A history or member verification.
- Enforce approved allow/deny matrix across all relevant Auth/Q&A/Notices/admin route and SQL paths, not only new UI. Keep login, reads, subscriptions, profile/withdrawal, owner recourse and one appeal per restriction action available.
- Define strict DB lock ordering for subject/restriction, current actor capability/restriction, action version and appeal; avoid replay and cross-case ABA. Revoke must invalidate old forms/sessions for the next privileged action. Preserve legacy capability data unchanged.
- Warn without restricting; retract through immutable compensating event. Restrict/unrestrict only manually with explicit audited reason, including a user-visible safe reason. Appeal review/closure never silently unrestricts.
- Avoid sanctions against privileged/capability-bearing subjects until separately approved; even currently restricted privileged actors must be denied their own new admin mutations.

## Milestones, verification and checkpoints

M0 — verify branch/main/clean tree; inventory every restricted/capability read/write including Q&A create/edit/delete, acceptance, D09/D11, notices subscription/source request, #25 user reports/appeals, reviewer/notice source admin and Auth. Produce actor x action x target table and concrete SQL/API lock design. STOP on any unknown elevated scope.

M1 — add forward-only 041+ private audit/state/appeal and least-privilege functions; no schema changes to existing migrations. Real isolated PostgreSQL/Supabase negative grants, race safety and protected history tests; separately checkpoint with code commit, push and actual remote SHA.

M2 — implement narrow server feature interfaces, safe DTOs and native admin/owner pages, existing route guards, correct no-store headers. Test 390/320 responsive, accessibility, private data/notes non-disclosure, and old forms.

M3 — dedicated adversarial tests: two managers simultaneous restriction/release, stale/ABA/idempotency, capability revoke/session race, target withdrawal, existing Q&A user-report identity and sanction-link, one initial appeal per separate action, warning retraction and admin action denial during active restriction.

M4 — regression verification: Auth/Verification/Notices, Q&A/Revision/D09-D11, acceptance/helpfulness and #25 Vault/moderation including image 404. Data-preserving populated 040->041 forward, repeat, rollback, dump/restore with independent backups, plus migration 001–040 immutability.

M5 — pinned npm ci, Harness52 fixtures, typecheck, all tests, production build, full+production audit, scoped secrets/hashes. Publish exact code SHA/CI then task/evidence-only final HEAD with CI, clean worktree and prepared honest handoff. STOP at ready-for-review; new independent Reviewer later. No PR, merge, Issue closure, branch deletion or production deployment until separate human permission.

## Risks and authority stops

- User approval specifies broad restricted behavior but does NOT approve privileged-subject sanctions, root/bootstrap grants, a privacy-wide account directory, emergency login suspension, purge policy, arbitrary role strings, or expanded architecture. STOP with concrete minimal proposal if any becomes necessary.
- Maintain conservative DB actor/account/target lock ordering; fail closed for invalid identity, versions and revoked capability. Ensure saved forms cannot reapply a warning or unrestrict after a new restriction.
- Rehearse with synthetic local data and preserve backups; no developer DB reset, real site scraping, notice_all or Production.
- Preserve earlier #25 security FAIL evidence as historical; do not claim a previous review covers new code.

## Plan updates

2026-10-14 M3/M4: Actual provider concurrency, sanctions HTTP/native Edge and 390/320 verification passed after repairing a screenshot-discovered contrast defect. Full 189 automatic tests and existing provider/HTTP/Edge regressions passed. New populated 041/042/043 failure/retry/repeat plus pre/post backup restoration passed. Historical recovery fixtures must compare their original fields while the new recovery test checks complete incarnation/audit rows; unconverted pre-Vault official evidence remains explicitly denied. Remaining #25 transport tests use their existing guarded 33100/33101 origins. Evidence preserves failures and distinguishes completed checks from pending reruns. No existing migration, dependency or production boundary changes are needed.

2026-10-13: Initial planning document prepared. No application changes or new tests yet.

## M0 inventory and concrete design — 2026-10-13

The user explicitly explained and approved switching the clean reused #25 checkout. `git fetch origin` and ordinary tracking `git switch` reached `30981e24c6c633a37b216013460bffe286e9e76b`; actual origin/main is `78bf0c589be065482b1e260c872d132a96a3b2f9`. Local main remains `7a4d4604b58d29c3fe44b7fdf166d51af0c5d64c`. Existing ignored `.recon` records remain in place. All eight required documents match the fetched assigned branch. Issues #27/#28/#29 were read; #28 is implementation authority and #29's bootstrap remains excluded. GitHub returned no open PRs. Runtime is Node 24.11.1 / npm 11.6.2.

### Actual permission inventory

Migration numbers below identify the latest effective definitions, not an intention to edit those files. All changes must be replacement definitions in 041+.

| Action / resource | Actual SQL gate and write path | Actual Next/service entry | Finding / treatment |
| --- | --- | --- | --- |
| Login/session, password recovery, own profile and withdrawal | `ensure_my_account` (001), `active_account_id` / `withdraw_my_account` / `consume_my_password_recovery` (004), `set_my_nickname` (007), recovery (002) | `/auth/actions`, `/auth/confirm`, `/account/profile`, `/account/reset-password`, `/account/withdraw`; `src/auth/account.ts`, `flows.ts`, `withdrawal.ts` | Confirmed provider identity and active lifecycle; restriction intentionally does not block these rights. Keep unchanged. |
| Own student-verification submission/status/cancel/upload | `create_my_verification`, `my_verification_applications`, `cancel_my_verification` (009); upload RLS and `finalize_my_verification` (010); deadline guards (013) | `/account/verification`, `/account/verification/actions`; `src/auth/verification.ts` | Keep applicant state/proof ownership and retention rules; no new restriction on self service. |
| Verification queue/proof/approve/reject/revoke | `verification_reviewer_id` / `has_verification_reviewer` (008) -> `reviewer_verifications`, `decide_verification` (011), `revoke_verification` (012), `authorize_verification_proof` (010) | `/account/verification/reviewer[/id]`, `/account/verification/proof/[id]`, actions route; `requireReviewer` | Existing reviewer helper checks capability/lifecycle/confirmation but NOT restriction and takes no capability lock. Replace helper with a locking restriction-aware check; retain target application/account and retention semantics. |
| Public Q&A list/detail/current and past revisions/acceptance/evaluations | Public read DTOs (037); visibility helpers (035), revision helpers (025–034) | `/qna`, `/qna/[id]`, question/answer histories and revision routes; `src/qna/read.ts`, `revisions.ts` | Public visibility/hidden tombstone rules remain independent of account sanction. No removal of historical data. |
| Question create/edit/delete; answer create/edit; begin evidence | `auth_private.qna_writer_identity` (014), called by `create_qna_question` (016) and write replacements in 037 | `/qna/actions`, create/edit/delete forms; `requireWriter`, `src/qna/write.ts`, `revisions.ts` | Already locks account FOR UPDATE, verification and restriction FOR SHARE; verified/cohort/profile and ownership/lifecycle checks exist. Reuse. No ordinary answer-delete RPC exists. |
| D-10 acceptance/change/cancel; D-11 and D-09 create/change/cancel | `set_qna_acceptance`, `set_qna_helpfulness`, `set_qna_currentness` (037) -> same writer helper | `/qna/actions`; `acceptance.ts`, `helpfulness.ts`, `currentness.ts` | Reuse writer gate plus question ownership / non-self vote / current revision / expected event token. Preserve old votes and acceptance. |
| Evidence upload compensation and server storage | `allocate_qna_evidence_object` (035) checks active verified unrestricted author; `confirm_*` validates already allocated object; `abandon_qna_evidence` (026) only owns an unpublished slot; cleanup functions only abandoned objects | Q&A action service -> existing server-only evidence adapter | Keep compensation available; it cannot publish or remove attached history. Final answer attach rechecks writer. No new service-role interface. |
| Q&A report / supplement / own receipt | `reporter_id`, `submit_qna_report`, `list_my_qna_report_receipts`, `get_my_qna_reporting_access` (036) | `/qna/reports[/new]`, `/qna/reports/actions`; `src/qna/moderation.ts` | Reporter gate already locks account/restriction; independent of profile/member verification. Owner receipt survives restriction. Preserve quotas and duplicate semantics. |
| Q&A moderator queue/detail/review/escalate/dismiss/hide/restore/finalize, recourse review | `moderator_id` (035) -> `require_moderator` (036); queue/reconsideration (036), latest case and mutations (040) | `/qna/moderation[/id]`, `/qna/moderation/actions` | Active confirmed specific capability and row locks exist, restriction absent. Replace only moderator gate. #40 case/content/action fencing remains unchanged. |
| Moderator-only Q&A image bytes | Service-only `begin_qna_evidence_delivery` (035) and `revalidate_qna_evidence_delivery` (039) separately read capability | `/qna/evidence/[id]` and existing platform adapter | Both require restriction checks for moderator mode; editing only `moderator_id` would miss them. Public mode remains public, durable permits and transport policy B unchanged. |
| Existing author's content-action recourse | `recourse_owner_id`, `get_my_qna_moderation_actions`, `request_qna_reconsideration` (036) | `/qna/my-actions`, `/qna/my-actions/actions` | Active owner, no verification/restriction gate. Keep unchanged, including one first request per independent action outside report quotas. |
| Public notices and source catalogue | 019 public read RPCs; 023 bounded catalogue | `/notices/all`, detail/source pages and sources | Preserve public DTOs, source IDs, first_seen_at, links and cooldown. No collector changes. |
| Own subscriptions/feed | `notice_private.require_account` (018), subscription/list (020), personal feed (021) | `/notices`, `/notices/sources`, `/notices/actions`; `subscriptions.ts`, `feed.ts` | Active confirmed account locked FOR UPDATE; restriction intentionally does not deny subscribe/unsubscribe. Keep unchanged. |
| New notice-source request, own cancellation, status | `create_notice_source_request`, `cancel_my_notice_source_request`, `list_notice_source_requests`, `my_notice_access` (022) | `/notices/requests`, `/notices/actions`; `requests.ts` | New request checks verified/unrestricted while holding account lock. Reuse. Existing own cancellation is self remedy, keep available. |
| Notice source metadata/request decision/defaults and private queue | `is_manager` / `require_manager` (022), replacement defaults (024) | `/notices/manage`, `/notices/manage/catalog`, `/notices/actions`; `management.ts` | Capability helper lacks restriction/capability lock. Replace helper, including `my_notice_access` and private-list call sites through the helper. |
| Service cleanup / retention / migration tooling | Service-only Auth cleanup 001–013 and Q&A vault 035–039; private tables have RLS/no ordinary direct grant | Existing server adapters, no browser capability | Keep existing narrow jobs. New sanction RPCs have authenticated-only grants, no service-role sanction or role-grant endpoint. Synthetic test operator is not an application actor. |

The complete direct `operational_restrictions` reads are 014/016, 022, 035 allocation, 036 reporting. Direct capability reads are 008 reviewer, 022 notice manager, 035 moderator and evidence admission, 039 delivery revalidation. Runtime `src` has no direct private-table writes to those axes. Initialization is 001. Privileged operational changes currently require an external DB operator; no application grant/revoke UI or sanction writer exists.

### Actor × action × resource matrix

`A` = allowed after the existing identity/resource conditions; `D` = denied; `O` = own resource only; `V` = verified+cohort+profile as required by current writer; `C` = exact independent capability. Every member entry assumes confirmed email and active lifecycle. Withdrawn identities retain guest public access only, not an authenticated account session. Ownership never overrides restriction or adds a capability.

| Action / resource | Guest | Unverified / revoked | Verified unrestricted | Restricted active | Capability holder unrestricted | Withdrawn |
| --- | --- | --- | --- | --- | --- | --- |
| Public visible notices/Q&A/history/image | A | A | A | A | A | A as guest |
| Login/recovery, own profile/withdrawal | D for private resource | O | O | O | O | D |
| Own subscriptions/feed, subscribe/unsubscribe | D | O | O | O | O | D |
| Own verification application/status/cancel | D | O under existing application state rules | Existing rules | Existing rules | Existing rules | D |
| Question/answer create and permitted own edit/delete | D | D | V + O for edits | D | Same V/O; no admin bypass | D |
| Acceptance/change/cancel on own question | D | D | V + O | D | Same V/O | D |
| D-09 / D-11 on other's current answer revision | D | D | V, non-self | D | Same V/non-self | D |
| New Q&A report or supplement | D | A | A | D | A unless restricted | D |
| Own report receipt / content-action recourse | D | O | O | O | O | D |
| New notice-source request | D | D | A | D | Verified and unrestricted | D |
| Cancel own existing notice-source request | D | O under existing state rules | O | O | O | D |
| Verification review, proof and decision/revoke | D | D without C | D without C | D | C=verification_reviewer | D |
| Q&A private moderation, hidden evidence, recourse review | D | D without C | D without C | D | C=qna_moderator | D |
| Notice private queue/metadata/defaults/decision | D | D without C | D without C | D | C=notice_source_manager | D |
| Sanction referrals/history/warn/retract/restrict/release/appeal review | D | D without C | D without C | D | C=account_sanction_manager, trusted ordinary non-self target | D |
| Own sanction status/history and first appeal per restriction | D | O | O | O | O; capability gives no owner bypass | D |
| Capability administration/bootstrap; sanction privileged target | D | D | D | D | D in #28 | D |

Service_role is not a member or blanket administrator: existing explicitly granted maintenance/vault functions only; no new sanction/grant RPC execution. Direct private-table access is denied to anon/authenticated, and no target UUID/role supplied by a form establishes authority.

### Proposed SQL, API and concurrency contract

1. **Canonical state and immutable records.** Reuse `operational_restrictions.restricted`. Add a generated version for compare-and-swap and a private current restriction reference. Add private warning/restriction action, appeal request/state/event records, bounded safe reason (1–500) and separate internal rationale (1–2000). Updates/deletes of history fail via triggers as well as RLS/grants. Warning/retraction never changes the Boolean; release is a distinct action and appeal closure never calls release. Each new restriction creates a new appeal subject. Legacy true states require an explicit provenance-preserving observation: record unknown original actor/time/reason as unknown, never invent an administrator action; retain the Boolean and offer a first appeal for that observed restriction. This is observation of existing state, not a new sanction on any account.
2. **No account directory.** Only an existing escalated `target_kind='user'` Q&A report is a referral. Its immutable submission and canonical `target_account_id` bind the subject. A narrowly defined Q&A adapter returns only opaque referral ID/version, safe public context ID and public author display when still visible, never reporter, allegation/explanation, report counts, private moderator notes, hidden snapshot, email or proof. Sanction manager may review this bounded context and their own sanction records. Pending/dismissed/non-user/forged referrals deny; no field accepts an authoritative account ID. Retraction/release derive subject from immutable sanction action, so later loss of public context cannot prevent correction. No change of Q&A case status or automatic action follows a sanction.
3. **Authority and stale forms.** Authenticate through verified provider user plus active SQL account. Check exact `account_sanction_manager`, actor unrestricted, and target active, distinct from actor and holding *no* capability string. Add generated grant incarnation to existing capability records without changing assignments; reinsert/update rotates it. Forms carry expected grant incarnation and target version; these are preconditions, never authority. Privilege withdrawal/regrant and false/true/false target ABA invalidate saved forms. Unknown capability strings count as privileged targets.
4. **Locking and retries.** Resolve IDs read-only, lock actor/target account rows in ascending UUID order before restriction/current-state rows, then lock actor capability FOR SHARE, relevant referral/action/state. Recheck identity/lifecycle/capability/restriction after lock acquisition. Account FOR UPDATE serializes with existing writer/report/notice/withdrawal paths; target lock and capability FK prevent a committed new grant from racing past the ordinary-target check. Revocation that wins first denies; an already locked authorized action may finish before revoke commits. No capability mutation endpoint is added. Verification/moderation read gates use shared actor/restriction/capability locks, retaining their existing target locks; deadlock/serialization errors abort the full transaction and require a fresh form, never partial audit.
5. **Idempotency.** Exact same actor/operation/referral-or-action/reasons/expected versions may return its original receipt only while current state still matches the committed result. Changed payload with reused preconditions fails; old release must never undo a later restriction. Appeal request is unique per subject/restriction and exact retransmission returns its original receipt even after closure; different resubmission cannot alter immutable explanation or consume the new-action opportunity. Appeal review/close uses its own version and records safe outcome separately; prefer a different reviewer in UI without a mandatory second-person gate.
6. **Routes and DTOs.** Auth feature owns member sanction status and appeal service; `src/admin` composes explicit public feature services. Native server-rendered `/account/sanctions` and bounded `/admin/account-sanctions` with detail/action routes; authenticated dynamic/no-store responses, same-origin POST, bounded allowlisted fields, safe error codes, no client privileged SDK. Own profile links to status; Q&A escalation links to the admin entry without giving qna_moderator sanction authority. Safe owner DTO excludes manager identity/internal text/referral allegations. 390px/320px forms use labels, wrapping and keyboard focus.
7. **Forward/recovery.** Never edit 001–040 or existing hashes. 041+ runs transactionally, snapshots existing state faithfully, adds exact grants, and changes only enumerated missing gates. Migration runner repeat is a no-op under tracked versions; failed forward transaction leaves baseline intact. Test populated synthetic 040->041+, injected rollback, repeat, independent pg_dump/pg_restore with comparison of notices, subscriptions, verification and complete Q&A histories. Do not downgrade schema under a running newer app or delete existing DB/backups.

### Verification execution and remaining uncertainty

Use `.node-version`, safe `npm ci`, Harness fixtures and normal memory checks. New meaningful authorization/state-machine tests go under `tests/auth`; existing recursive test discovery includes them. New guarded loopback provider tests must exercise real multiconnection commits/locks, RPC grants, all matrix denials, synthetic privilege revoke/regrant, competing managers/withdrawal, idempotency and legacy observation. Synthetic fixture capability seeding is explicitly local test data, never a real operator grant. Use existing guarded stack utilities and separate generated scratch DBs for migration recovery. HTTP/Edge fixtures use only generated members; inspect native forms and scroll width at both requested widths. Existing #25 Vault policy B and cross-case restore tests remain required. Current inventory is source evidence only; no runtime assertion is established by this plan.

## M1 implementation update — 2026-10-13

041 adds database-owned grant and restriction incarnation tokens and fills the enumerated restricted administrator gaps. 042 adds private immutable action/appeal history and bounded owner/manager RPCs. All privileged targets (including unknown capability strings) and self targets deny. Manager history is paginated at 20 rows, with a separately reachable current action. An immutable action-ID detail route permits correction when its public referral is gone and permits review of an observed legacy restriction without any account directory.

Adversarial memory testing exposed an actor restriction false/true/false saved-form hole: the original actor check only required the current Boolean. The repaired mutation contract additionally requires the actor's database restriction incarnation. Capability transitions rotate a subject's version even on grant/remove ABA, without changing the Boolean or assignments; only matching existing provenance state is advanced, so an unrelated operator Boolean change remains fail-closed. Lock order remains ordered accounts, restriction, capability, then case/state. Real multi-connection deadlock/revocation tests remain necessary; a transaction aborted by PostgreSQL is never a partial action. A 30-action/minute actor throttle protects the mutation endpoint and never restricts a member automatically. Appeals remain independent and first-per-action.

A separate generated local stack under ignored `.recon/issue28-<random>` is used to preserve existing developer volumes. The integration helper accepts only this exact generated tag pattern, matching project ID and canonical local path; existing defaults and loopback guards remain. Synthetic capability rows are test fixtures only. M1 SQL memory validation is a partial milestone; actual provider/races/recovery are still outstanding before acceptance.

## M2/M3 update — 2026-10-14 KST

Native owner and manager pages now use allowlisted DTOs and bounded same-origin native POST forms. Only the exact new `/admin/account-sanctions/:path*` matcher is added to the existing session-refresh/private-cache proxy; its underlying behavior remains unchanged. This minimal route integration is required for the approved new administrator pages. Profile and escalated user-case links point to the new entry points. Owner DTOs strip unexpected internal fields again in TypeScript; ordinary and other-capability holders cannot obtain manager controls.

Actual PostgREST found a 25006 regression absent in memory: the old STABLE `has_verification_reviewer` RPC is executed read-only by PostgREST but 041 now takes authorization locks. Forward-only 043 marks only that existing Boolean RPC VOLATILE, preserving signature/grants. The first full automated suite also exposed an old fixture restricting both applicant and reviewer before allowing a decision; the test now explicitly verifies reviewer denial, lifts only the synthetic reviewer restriction, and retains the original restricted-applicant/reapplication assertions. No approved behavior is weakened.

Six actual provider groups pass: raw permissions/forged authority/DTO, warning and competing restriction, restricted community actions/owner remedies, concurrent appeal review and release/restriction ABA, current-session revoke/regrant and actual waiting lock, and withdrawal-first waiting lock/immutable history. Actual HTTP/member/admin Edge and broader regressions remain in progress. Production build initially hit Windows sandbox junction denial; identical safe build outside that filesystem restriction passed. No dependency/runtime/workflow changes are needed.

## M4/M5 completion and independent review entry — 2026-10-14 KST

Code checkpoint `912f97fb75b914df867f7afdd5208aa967d5daf1` completes implementation and self-verification. A seventh actual provider group verifies action-before-revoke ordering and every restricted administrator gate. New sanctions HTTP/native Edge (390/320 and contrast), existing provider8/HTTP9/browser9/migrations8/security8, full automatic189, Harness52, typecheck, build, full/production audit, protected40 and exact code CI all pass. See Evidence for repaired failures, exact scope, receipts and CI. Final document-only checkpoint must also pass CI; its SHA/result is reported after commit without a self-referential record.

Review the full diff from `78bf0c589be065482b1e260c872d132a96a3b2f9`, including the pre-implementation contract setup at30981e2. Main/released state is unchanged. Inspect041 gate replacements and043 PostgREST volatility;042 target adapters, account/capability/restriction locks, incarnation transitions, immutable action/appeal events and least privileges; then the native routes and strict request/DTO boundaries. Audit old-form correction after hidden context, subject privilege/withdrawal, revoke ordering, ABA and self-remedy exceptions. `src/proxy.ts` changes only the new private-route matcher. No unrelated dependencies, collection logic or workflows changed.

### Reproducing actual checks safely

Use pinned Node/npm and the workflow memory environment for `npm ci`, `npm run check:harness -- --fixtures`, `npm run typecheck`, `npm test`, `npm run build`, `npm audit` and `npm audit --omit=dev`. Stop any server sharing `.next` before building. Actual tests additionally need local Linux Docker, the repository-pinned Supabase CLI and disposable Edge; local ports54321/54322/54324 must be available. Never substitute hosted credentials or reset an existing development project.

For a fresh isolated stack, generate a new 12-hex tag `issue28-<hex>` and an unused `.recon/<tag>/supabase/migrations` directory. Copy the repository's `supabase/config.toml` with only `project_id` replaced by `aichive-<tag>`. Copy `db/schema.sql` to that new directory as `202610060000_notice_baseline.sql`, then copy all canonical043 migration files unchanged. This test-only existing notice schema bootstrap explains the extra local migration ledger row; it is not a production migration. Set `AUTH_TEST_STACK=<tag>`; `stackLocation()` rejects other tag/path/project combinations. Keep generated credentials in the helper's process environment, never in reports. The current session's isolated tag is `issue28-226a3e3771e5`, stopped with data retained; existing development volumes were never reused.

Invoke exported `pinnedCli()` from `tests/auth/integration/local-stack.ts` with `['start','--exclude','studio,realtime,imgproxy,edge-runtime,logflare,vector,supavisor']`; check its status without printing credential-bearing output. Run `node --import tsx tests/auth/integration/sanctions.ts` for actual SQL/PostgREST races. Set `AUTH_TEST_APP_ORIGIN=http://localhost:33100` and start `node --import tsx tests/qna/integration/serve.ts` for the Production HTTP/native UI suites;33100 also satisfies the existing policy-B transport receiver and33101 worker guard. With the same environment run:

```text
node --import tsx tests/auth/integration/sanctions-http-browser.ts
node --import tsx tests/auth/integration/sanctions-regression.ts provider
node --import tsx tests/auth/integration/sanctions-regression.ts http
node --import tsx tests/auth/integration/sanctions-regression.ts browser
node --import tsx tests/auth/integration/sanctions-regression.ts migrations
node --import tsx tests/auth/integration/sanctions-regression.ts security
```

Run groups sequentially: security tests temporarily change a local transport grant and restore it. The runner optionally accepts one listed suite for focused reruns, preserves nonzero exits and stores concise redacted receipts. Migration suites use newly generated scratch DBs; the new sanctions suite retains unique pre/post dump files and compares complete new history/version rows. Keep those archives and existing .recon records. Fixture cleanup is guarded by exact synthetic ownership, with immutable triggers re-enabled transactionally; it is test machinery, not an application deletion route. Finish by checking no owned fixtures/permits remain, stopping owned servers and calling `pinnedCli(['stop'])` for only the selected generated project, retaining all volumes.

Ready-for-review is the stopping point. A new independent reviewer session is mandatory before any PR. Hosted CDN and all production/bootstrap/capability-governance actions remain excluded; no independent review, PR, merge, Issue closure, branch deletion or release occurred here.
