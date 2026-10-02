# AICHIVE product specification

Status: human-approved scope, 2026-10-02. This document owns intended product behavior and priorities, not implementation status. See [PROJECT_STATE](../PROJECT_STATE.md) for main/released capabilities.

## Users and outcome

Primary users are KNU AI-major freshmen. Secondary users are current AI-major students, including seniors acting as answerers and information contributors. The product should help these users find relevant university information and get useful answers from their community.

## Approved priorities

| Priority | Scope |
| --- | --- |
| P0 | Auth/Profile; personalized notices; source registry/subscription/request; Q&A; answer acceptance/helpful; minimum admin; authorization/RLS/security |
| P1 | Information validity/change status; timetable; timetable attachment to Q&A |
| P2 | Similar-question assistance; tag assistance; notification/PWA; contribution features |

Priority is not a completion estimate or an implementation claim. Each feature needs a task contract with concrete behavior and acceptance criteria before implementation.

## Decisions still needed

Exact roles, authorization cases, provider choice, personalization inputs, source approval workflow, moderation behavior, timetable inputs, and any AI/API budget remain to be specified in their relevant tasks. Do not invent them from the priority names.

## Non-goals of harness setup

Issue #2 documents this approved scope but implements none of these product features. It does not change UI, schema, scraper behavior, dependencies, or infrastructure.

Product changes require human approval and an update here. Architectural rationale belongs in [decisions](../decisions/0001-project-harness.md), technical boundaries in [architecture](../architecture/OVERVIEW.md), and implementation work in task records.
