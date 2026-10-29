# AICHIVE product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

The approved primary audience is incoming students in Kyungpook National University's AI major, with current students and senior contributors also participating. Visitors browse on phones and desktop browsers. Existing designated operators use feature-specific management screens.

## Product Purpose

Collect school notices into a searchable feed, let members subscribe to sources, and preserve useful questions and answers for the community. Canonical product policy is [docs/product/SPEC.md](docs/product/SPEC.md); this file is a concise design-context index, not a replacement authority.

## Capabilities and Constraints

- Existing Next.js/React/TypeScript application using CSS Modules/general CSS and self-hosted Korean fonts.
- Public and personal notices, source subscriptions/requests, original links, metadata-only notice detail. Subscriptions do not imply delivered notifications.
- Public Q&A with gated participation, author-specific actions, immutable revision history, acceptance, helpfulness and information-currentness evaluations.
- Existing capabilities cover member verification, notice-source management, Q&A moderation and account sanctions. Authorship, verification, restriction and management authority are separate axes.
- Preserve source IDs, first_seen_at, publication/observation/collection date distinctions and existing service/API/permission contracts.
- Real account/data writes, production deployment and main merge are separate approvals. Use isolated synthetic presentation fixtures for this UI task.

## Brand Commitments

Preserve the AICHIVE name and the readability-first B composition. On 2026-10-29 the user approved refining the provisional visual system to reduce generic tinted cards, reconsider the representative color and prioritize Korean typography from their six-font shortlist. Use restrained charcoal-led actions, typography and functional grouping; keep status/error meaning explicit. The prior school-red/Gothic A1 combination is historical, not a binding identity. Proposal A remains an independent alternative. Users prioritize consistency, clean hierarchy, intuitive functions, Korean reading and mobile searching.

## Product Principles

- Put searching and reading before auxiliary metrics.
- Explain states and actions in familiar Korean.
- Keep shared controls and visual conventions consistent across roles.
- Show only capabilities and data the existing product actually provides.

## Evidence on Hand

The existing app and canonical documents are authoritative for behavior. Public deployed notices, sources, Q&A and login screens were visually inspected during analysis; the deployment's exact build SHA was not independently established. Authenticated author/admin states require separate isolated verification. [Task #71](harness/tasks/71-readable-ui.md) owns implementation evidence.
