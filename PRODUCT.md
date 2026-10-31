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

Preserve the AICHIVE name, self-hosted SUIT and Korean readability. On 2026-10-31 the user selected proposal 2, 캠퍼스 피드, for notices and Q&A with balanced phone and desktop use. White, ink and KNU red are the only three base colors; [DESIGN.md](DESIGN.md) owns the exact tokens and light/dark roles. This approval supersedes the earlier charcoal-only presentation direction.

Keep hierarchy, familiar Korean labels and visible navigation consistent across roles. State and permission meaning remain explicit in text and semantics within the three-color palette. The selected composition belongs in the [surface contract](.impeccable/surfaces/src-app-notices.md); it adds no product features or access rules.

## Product Principles

- Put searching and reading before auxiliary metrics.
- Explain states and actions in familiar Korean.
- Keep shared controls and visual conventions consistent across roles.
- Show only capabilities and data the existing product actually provides.

## Evidence on Hand

The existing app and canonical documents are authoritative for behavior. [Task #85](harness/tasks/85-campus-feed.md) and its [evidence record](harness/evidence/85-campus-feed.md) own current implementation and verification status. Implementation commit `79e0d40a66134c4d524902aaf4a6f58091096683` passed the 309-test suite, focused checks and build. Current-source browser capture is BLOCKED: CUA and Node REPL kernel-asset initialization fail with missing-path OS error 3. Selected-proposal captures are comparison references; earlier [Task #71](harness/tasks/71-readable-ui.md) captures and font observations are historical evidence. Neither establishes current visual behavior. Authenticated author/operator interactions still require isolated verification.
