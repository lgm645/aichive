# Evidence #44: Member onboarding guidance

[Contract](../tasks/44-member-onboarding.md). Base e179b8588ec4c787c99d0f1649d00c1f7ff1c6f1.

Recorded 2026-10-26 (Asia/Seoul). Subject: base above plus the uncommitted six-file Issue44 diff. Windows Node24.11.1/npm11.6.2; DB_DRIVER=pglite, PGLITE_DATA=memory://, DATABASE_URL empty, telemetry disabled.

| Check | Result | Observation |
|---|---|---|
| node --import tsx --test tests/app/profile-guide.test.ts | PASS | 8/8; six nickname/verification combinations, no extra client reads, native profile/logout fields preserved, denied account safe path, no identifier in HTML |
| npm run typecheck | PASS | Exit0 |
| npm run check:harness | PASS | 19 contracts, 52 boundary fixtures; exit0 |
| Final-head full CI/build and independent review | NOT_RUN | Required after remote checkpoint |
| Browser layout/click and hosted E2E | NOT_RUN | Browser tools cannot initialize; actual Auth/data changes excluded |

AC1–4 covered by executing the actual TSX modules with narrow service/Next doubles. AC5 CI/review pending. These tests do not establish real browser behavior or provider authentication. Prior hosted Auth PASS evidence, migrations001–044 and existing account data are unchanged.

Independent review at f2f95d37b5030c5d8672069478f853fb9d86ec5f found F01/P2: new guide inherits #ededed from AuthFrame over #f7f7f8, giving only 1.09:1 light-theme contrast. Reviewer reran 8/8 tests, Harness and non-incremental types PASS; no other findings. A new actual-stylesheet palette check reproduced FAIL at 1.09:1 before the CSS fix. The guide now chooses theme text and accent colors explicitly; corrected checks and re-review are required. This is a computed stylesheet check, not browser rendering evidence.

F01 correction plus the scoped shared account foreground repair: 9/9 focused tests, types and Harness PASS (exit0). Both actual root palettes meet 4.5:1 for guide body/links and common frame text; reviewer --fg override remains supported. Shared account links inherit readable text instead of browser-default link colors. Only color/underline styles changed in the common form stylesheet; authentication/form behavior unchanged. Subject: f2f95d37 plus this corrective diff. Corrected-head CI and independent re-review remain pending.
