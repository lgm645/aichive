# 0002: Auth / Account / Profile foundation

Status: Accepted by human approval for [Issue #9](https://github.com/lgm645/aichive/issues/9), 2026-10-07.

## Context

The notice application has no application identity, user schema or versioned migration history. [SPEC](../product/SPEC.md) D02/D03/D04/D05/D06/D07/D17 owns product semantics. The later human Issue #9 decision supplies exact nickname details, including **no MVP nickname change cooldown**; SPEC text is preserved.

## Decision

- Supabase Auth owns passwords, email confirmation/recovery and provider sessions. Use the approved supabase-js and SSR SDKs, cookie PKCE and Next 16 proxy refresh with request-local browser/server clients.
- Server authorization uses verified provider identity and current application lifecycle. Never trust cookie user objects, supplied account IDs or editable provider metadata for privilege. Normal user operations use publishable configuration plus the user JWT; no service-role CRUD.
- Stable application `account_id` differs from nullable unique `auth_user_id`. Provider deletion sets linkage null and does not delete application/archive identity. Member verification, application processing, operational restriction and capability state remain separate. No proof/application workflow is added.
- `supabase/migrations/*.sql` is the sole new migration source. Existing notice `db:init` remains bootstrap. New migrations are additive, initially protected by minimum grants/RLS, and never run in web requests.
- Private account/state/claim/cleanup tables live in unexposed `auth_private`. Exposed profile reads require current ownership. Direct client insert/update/delete remain denied even if a future grant is accidentally added; narrow caller-checked functions perform atomic nickname and lifecycle operations. Privileged columns are never user-editable.
- Required nickname is trimmed/NFKC normalized, 2-20 Unicode code points, letters/numbers/underscore/hyphen only. A fixed Unicode 16 L/N class makes DB validation independent of POSIX classification. The DB computes NFKC + Unicode 16 full default case-folding + NFKC keys, constrained uniquely; locale-specific Turkic folds are excluded. This implements approved case-insensitive comparison, including final sigma and sharp-s, consistently across database locales. The app never supplies a key. No cooldown is implemented.
- Withdrawal commits current-account denial before provider revocation. A valid old access token does not restore server/RLS access. Cleanup failures leave a retryable job and stable identity, never an archive cascade deletion.
- Reservation remains while attribution is retained or not yet established. Only the privileged future archive/cleanup integration can establish absence and completed privacy cleanup; then the nickname can be released. No retention period, Q&A feature or permanent universal reservation is invented.

## Consequences and verification

The first schema requires non-owner denied-access tests and isolated provider/RLS checks before release. Memory PGlite tests use a synthetic auth schema and prove only that model; they are not Supabase integration. Docker/CLI unavailability blocks those external checks only, not remaining implementation.

The [Task](../../harness/tasks/9-auth-account-profile.md), [plan](../exec-plans/9-auth-account-profile.md) and [Evidence](../../harness/evidence/9-auth-account-profile.md) own scope, sequencing and observed results. Rollback disables new Auth entry points or uses isolated restore/forward-fix; no destructive down migration is offered.
