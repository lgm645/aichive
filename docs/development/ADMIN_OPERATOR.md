# Initial administrator operations

Policy: [ADR 0004](../decisions/0004-single-operator-admin.md). Task/evidence: [#68](../../harness/tasks/68-admin-bootstrap.md). Existing feature server/RLS gates remain authoritative.

## Scope

One operator's primary and backup accounts receive the same four existing work capabilities. App OTP and two-person approval are deferred. Membership verification is independent: registration does not mark either account as a verified student. The roster is fixed after first setup; generic appointment, a fifth capability_manager role and replacement-account recovery are absent.

Two accounts cannot provide independent-person approval. Real student-proof processing, old proof Signed URL invalidation and the advanced #32 security implementation are not established by this tool. Use synthetic proof only for separately isolated feature verification.

## Provision and preview

Apply only the new forward migration after all existing predecessors. It creates no login/password and grants no account authority. auth_private remains non-exposed. Neither anon, authenticated nor service_role may execute operator functions. The NOLOGIN `aichive_admin_operator` role can execute only the fixed preview/apply/audit/purge procedures; it cannot read/update tables or appoint arbitrary accounts after initialization. A separately provisioned operator login may assume that role. The migration owner can execute the same reviewed procedure. Never use the app's service key as operator credentials or expose an operator database URL to Next/client/Actions collection.

Supply these privately in the operator process environment, not command arguments, tracked files or CI artifacts:

| Variable | Value |
| --- | --- |
| `AICHIVE_ADMIN_DATABASE_URL` | Operator-only database URL, absent from app runtime |
| `AICHIVE_ADMIN_PROJECT_REF` | Exact approved AICHIVE project; local synthetic runs use `local-<tag>` |
| `AICHIVE_ADMIN_LOCAL` | `1` only for explicit loopback synthetic runs |
| `AICHIVE_ADMIN_PRIMARY_ACCOUNT_ID` | Confirmed primary internal account UUID |
| `AICHIVE_ADMIN_BACKUP_ACCOUNT_ID` | Confirmed backup internal account UUID |

Run `npm run admin:operator -- preview`. It returns bounded eligibility flags, current grant versions, installation state, a fingerprint and preview time/expiry. It changes no rows. The CLI accepts only the designated AICHIVE hostname/project or opted-in loopback; notice_all and arbitrary external hosts are denied. Preview output includes account IDs and belongs only in the operator terminal, never a public PR/evidence log.

## Initialize

Compare the exact project, both IDs, confirmed/profile/active flags, restrictions and existing grants against the approved target plan. Keep unexpected capabilities; stop rather than deleting them. Populate the following from the inspected preview, valid for five minutes:

- `AICHIVE_ADMIN_OPERATION_ID`: fresh random UUID for this exact operation.
- `AICHIVE_ADMIN_FINGERPRINT`: returned state fingerprint.
- `AICHIVE_ADMIN_PREVIEWED_AT`: returned preview timestamp.
- `AICHIVE_ADMIN_CONFIRM`: `initialize:<operation UUID>`.

Run `npm run admin:operator -- initialize`. On success there are eight explicit assignments. Existing legitimate assignments are preserved and counted as zero newly changed rows. Both accounts and success audit commit together. Save only the random operation ID and concise nonpersonal receipt in evidence. Same-operation retry returns the receipt without changing authority; changed payload or new initialization refuses. Receipt expiry refuses execution, never treats it as a new request.

Existing authorization uses stable account IDs and live grant/restriction versions. A successful CLI receipt is not a browser test: confirm the two accounts can open `/account/admin`; an ordinary account must not see private history or access protected RPCs. The profile page links the menu only after the server's roster/capability check. The menu links existing verification, notice-source, Q&A moderation and sanction surfaces. Real proof viewing/decisions are outside registration acceptance.

## Revoke and restore

Obtain a fresh preview. Set a new operation UUID, fingerprint/time, `AICHIVE_ADMIN_TARGET_ACCOUNT_ID` to one roster account, and `AICHIVE_ADMIN_CONFIRM` to `revoke:<operation UUID>` or `restore:<operation UUID>`. Run the matching command. Revoke deletes only the four approved assignments; it does not withdraw the account, alter student verification, delete audit or change ordinary membership. Existing live feature checks deny subsequent privileged requests. Saved forms remain invalid after restore because grant versions change. Already issued proof Signed URLs are not closed by this operation; do not claim full emergency Hold.

Restore requires current confirmed email, active lifecycle/profile and no restriction. Revoke works even if the target is restricted/withdrawn. Both can be revoked; later recovery requires the separately held operator access, not an app endpoint. This is not protection against operator/database-owner compromise. After a withdrawn roster slot's identity is purged, use `retired` for that slot's account variable to operate on the remaining slot. Never replace a purged slot with another account.

## Audit and retention

`npm run admin:operator -- audit` returns the first bounded 50 records; the ordinary-session `/account/admin` page supports pagination for live roster accounts. No ordinary app role can edit/delete records. Records hold database execution role, operation/time/action, internal target link and changed count, not emails, tokens, passwords, proofs or free-text reasons. The CLI reports only fixed errors; diagnostic failures do not persist raw exception payloads. Detailed-reason and failed-access audit storage are not introduced in this slice.

New successful-operation audit expires at 180 days; all personal account/hash linkage is removed no later than 90 days after the linked account's withdrawal. Expired data is also filtered/redacted in read results if the cleanup job has not run. Set `AICHIVE_ADMIN_CONFIRM=purge-expired-audit` and run `npm run admin:operator -- purge` daily using an app-independent operator process. The command alone does not install a schedule; record actual scheduler, responsible owner, execution and failure monitoring before claiming automatic retention. Minimal initialized/used-operation markers remain without identity to prevent replay.

Backup retention target is at most 30 days, pending provider feasibility and actual configuration; this is not a claim about current backups. On restore, reconcile later revocations/used-operation markers and apply retention before reopening admin access. If reconciliation is unavailable, keep access closed rather than trusting the older authority snapshot. D-05 and existing Q&A/verification/sanction audit policies are unchanged.

## Recovery

Failed SQL application rolls back; use a forward repair if already applied. Failed registration changes none of that request's grants/audit. Keep the fixed roster marker. Do not fix failure by direct grant INSERT, rerunning bootstrap under a new operation ID, exposing a hidden endpoint or copying secrets into chat. If both app accounts and operator access are lost, confirm infrastructure ownership and approve a separate recovery procedure.
