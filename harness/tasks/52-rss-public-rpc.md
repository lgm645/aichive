# Task #52: Remove privileged DB dependency from public RSS before deployment

## Contract

- Issue: https://github.com/lgm645/aichive/issues/52
- Product requirement/decision: Preserve existing public RSS feed as a read-only view of the D-12 public notice data; reuse the same approved Supabase RPC access boundary as /notices/all.
- Outcome: The RSS route renders existing notice metadata using an anonymous cookie-free public RPC client; Vercel web runtime need not store the scraper/database-writer URL.
- Base commit: 0a0f91df275645064ffc65ba3ea0b93911064c11
- Dependencies: Existing authConfig, serverAuthClient, publicFeed, source-safe URL validation, no package changes.
- Allowed modification areas: src/app/feed.xml/route.ts, tests/app/rss-feed.test.ts, DEPLOY.md, this task and matching evidence.
- Forbidden modification areas: scraper adapters, registry, collection workflows, DB/schema/migrations/RLS, production Supabase/Vercel/Auth settings, GitHub Secrets, notice_all, Issue #32 and PR #35, legacy refresh PR #51.
- Non-goals: Deploying or configuring Vercel, enabling live collection, registering provider credentials, changing authentication or adding RSS writes.
- Acceptance criteria:
  - AC-1: RSS obtains up to 100 public notices via two paged list_public_notice_feed RPC calls, not the legacy direct database reader.
  - AC-2: Source, category and text filters use existing feed validation; output preserves valid RSS XML, escaped fields, safe source links, stable IDs and published/observed time labels.
  - AC-3: RSS uses explicit configured APP_ORIGIN, a cookie-free anonymous server client, no DATABASE_URL, and no token or internal error disclosure. Invalid filters and unconfigured/provider failures return safe non-2xx results.
  - AC-4: No hosted data/auth/configuration changes, collection, other source/writer logic or original 11-source target changes. DEPLOY guide explicitly separates viewer and collector authority and removes unsafe legacy initialization.
  - AC-5: Focused offline deterministic tests and exact PR-head Harness, typecheck, full tests and build pass; Draft PR awaits human review/merge approval.
- Required verification: npm run check:harness; node --import tsx --test tests/app/rss-feed.test.ts; npm run typecheck; npm test; npm run build, in PGlite memory/no external credentials.
- Approval boundaries: Safe code, test, documentation, Issue and Draft PR allowed by requested development work; no merge, deploy, hosted settings/credentials, live requests or collection.
- ExecPlan: none
- Evidence: ../evidence/52-rss-public-rpc.md

## Checkpoint

- State: implementing
- Branch: fix/52-rss-public-rpc
- Last remote checkpoint SHA: 0a0f91df275645064ffc65ba3ea0b93911064c11
- Last verified commit SHA: none
- Last completed milestone: Scope preflight on main identified RSS direct DB import and stale deployment guide; other AICHIVE public notice pages already use RPCs.
- Next exact action: Implement SSR anonymous RSS and offline tests; update deploy guide; run CI and review the branch diff.
- Blockers: no live deployment approval, by design
- Checks still required: focused tests, exact-head CI, review, human merge approval.

## Implementation discoveries

- The legacy RSS route imports getNoticesCached and silently returns 200 with zero items when database access fails; deploying it as-is may require privileged DATABASE_URL in the public web environment.
- Public RPC list_public_notice_feed is paged at 50 items with a stable Notice DTO and safe original URL; two pages can preserve RSS's prior 100-item limit.
- The Auth app origin is validated by authConfig, allowing absolute RSS links without trusting the incoming request Host header.
- Supabase Redirect URL allow-list and Site URL settings must be configured separately for the future production hostname; no such settings are changed here.
