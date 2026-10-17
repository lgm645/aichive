# Task #29: 경로 B 선택 추적과 구현 차단 계약 준비

**PATH_B_SELECTED — 경로 선택과 문서/Issue/Draft PR 준비만 승인. 구현은 IMPLEMENTATION_BLOCKED_PENDING_POLICY_APPROVAL.**

2026-10-17 후속 사용자 지시가 기존 제안의 경로 선택·Issue/PR 생성 대기를 이 문서 작업에 한해 갱신했다. 최초 제안과 Evidence는 보존한다. [하위 Issue #32](https://github.com/lgm645/aichive/issues/32)는 작업 계약 초안이며 코드 착수 승인이 아니다.

## Contract

- Issue: https://github.com/lgm645/aichive/issues/29
- Product requirement/decision: [SPEC D-17](../../docs/product/SPEC.md#d-17--관리자-capability와-책임), [Epic #27](https://github.com/lgm645/aichive/issues/27), Issue #29의 기존 보안 원칙 및 2026-10-17 사용자의 경로 B 채택/구현 준비 지시.
- Outcome: 경로 B와 두 동등한 공동 창립자 구조의 선택을 네 문서에 반영하고, 구현 차단 하위 Issue 하나 및 main 대상 Docs-only Draft PR로 추적한다. 합성 구현/비공개 시연/공개 운영 전의 미승인 결정을 구분한다. 이번 계약은 구현 작업의 승인 계약이 아니다.
- Base commit: 6dc69f2ea96b558cf10bdfec9f5d4a6717e1b73e
- Dependencies: CLOSED/completed Issue #28, merged PR #30/#31, 보존 대상 Migration 001–044, Issue #29의 미확정 Bootstrap/Recovery 정책.
- Allowed modification areas: 이 Task, 대응 Evidence, `docs/exec-plans/29-contest-admin-scope.md`, `docs/exec-plans/29-contest-admin-issue-drafts.md`만. 기존 `chore/29-contest-admin-scope`의 문서 체크포인트, Issue #29 선택 댓글, 초안 A 기반 구현 차단 Issue 정확히 하나(#32), 이 네 문서만 포함하는 main 대상 Docs-only Draft PR 하나. 생성 전 원격 중복 검사.
- Forbidden modification areas: 애플리케이션·테스트·SQL·기존 Migration/hash inventory·설정·의존성·lockfile·workflow·SPEC·PROJECT_STATE·기존 Stage A 계약/증거/리뷰; 실제 DB·사용자·권한·MFA·Storage·운영 환경·Production·notice_all. 추가 Issue(B/C 포함), 구현 PR, ready 전환, merge, release, Issue 종료, 브랜치 삭제, 기존 문서/Evidence 삭제, 실제 scraping 금지.
- Non-goals: 코드 구현, 새 역할/master_admin, 일반 UI의 최고 권한 부여/회수, 실제 계정 신원 확인/권한 설정, 학생회·학과사무실 임명/자동 승계, D-09 관리자 확인 구현, 감사 영구 보존 정책 확정.
- Acceptance criteria:
  - AC-1: 실제 main이 6dc69f2ea96b558cf10bdfec9f5d4a6717e1b73e, 계획 branch HEAD가 cb610d0c13fdd3cf7c69b7e2610abbc250821415인지 최초 재확인한다. 불일치/예상 밖 작업 트리 변경이면 덮어쓰지 않고 STOP한다. Issue #27/#28/#29 및 001–044 보존 근거를 기록한다.
  - AC-2: B-1 일반 위임·회수와 B-2 Bootstrap/Recovery를 분리하여 A/B의 코드·DB·테스트·운영 절차 및 제외 범위를 비교한다.
  - AC-3: 사용자 선택 경로 B, 두 개인 각 다섯 capability/총 10개 연결과 B-1 유예를 승인 사항으로 반영한다. P1–P8 중 나머지 실행 정책은 미승인으로 유지한다.
  - AC-4: 기존 네 업무 화면/권한 검사의 재사용 근거, 즉시 활성화 효과, 새로 필요한 보안 경계와 최소 도구를 구체적으로 제시한다.
  - AC-5: 신원/MFA, 원자성, 감사, 1회 실행/replay, self-grant, 전체 관리자 차단, 마지막 관리자/탈퇴, 양측 접근 상실 Recovery 및 Stage A 회귀를 누락하지 않는다.
  - AC-6: P1–P8의 남은 결정에 추천안/대안을 제시하고 합성 구현 전, 비공개 시연 전, 실제 학생 공개 운영 전으로 나눈다. 초안 A만 #32로 추적하고 B/C는 미생성으로 유지한다. 독립 리뷰·CI·격리 검증 계획 및 두 창립자 공동 확인≠외부 독립 2인 승인을 명시한다.
  - AC-7: 승인된 문서 네 개만 변경하여 Harness/Diff·원격 SHA를 기록한다. 중복 없이 생성한 #32는 IMPLEMENTATION_BLOCKED_PENDING_POLICY_APPROVAL, PR은 main 대상 Draft임을 확인하고 #29 체크포인트에 연결한다. CONTEST_ADMIN_PATH_B_TRACKED_DRAFT_PR 또는 CONTEST_ADMIN_SCOPE_UPDATE_BLOCKED로 보고 후 STOP한다.
- Required verification: 문서/링크/범위 점검, `git diff --check`, pinned Node/npm 및 안전한 memory DB 환경의 `npm ci --no-audit --no-fund`, `npm run check:harness`; 원격 SHA/API, 정확히 네 PR 파일과 Draft 상태, 최종 PR HEAD의 CI 확인. 실제 DB·MFA·독립 보안 검증은 이번 문서 작업의 PASS가 아니다. 미래 구현 검증은 ExecPlan에 별도 명시한다.
- Approval boundaries: 경로 B, 두 공동 창립자 구조, B-1 유예와 문서/Issue/Draft PR 준비만 승인되었다. P1–P6, P7 후속 위임 세부 정책, P8은 미승인이다. 합성 계정 구현도 관련 정책·정확한 범위·독립 설계 리뷰와 명시적 사용자 구현 승인 이후다. 실계정/Production/배포/DB 쓰기는 별도 승인이다.
- ExecPlan: ../../docs/exec-plans/29-contest-admin-scope.md
- Evidence: ../evidence/29-contest-admin-scope.md

## Checkpoint

- State: implementing
- Branch: chore/29-contest-admin-scope
- Last remote checkpoint SHA: cb610d0c13fdd3cf7c69b7e2610abbc250821415 (이번 지시 시작 시 원격/로컬 일치와 clean worktree 확인). main은 6dc69f2ea96b558cf10bdfec9f5d4a6717e1b73e 그대로다.
- Last verified commit SHA: ed6e85a24a48d291ec4187e939e87dda7a6463f4 (정확한 문서 HEAD에서 Harness15계약·52fixtures, clean diff/status, main 대비 문서 4개만 추가 확인. 새 runtime/독립 보안 검증 아님).
- Last completed milestone: 기준 SHA/clean tree 및 원격 중복 없음 확인. 초안 A를 구현 차단 Issue #32로 정확히 하나 생성하고 #29의 실제 sub-issue 연결/read-back 확인.
- Next exact action: 네 문서의 경로 B 선택/P1–P8 및 #32 참조를 검증·push하고 Docs-only Draft PR과 #29 체크포인트를 기록한다. 최종 원격 SHA/CI 확인 뒤 보고하고 STOP한다.
- Blockers: 문서 준비 작업의 차단 사유 없음. #32 구현은 IMPLEMENTATION_BLOCKED_PENDING_POLICY_APPROVAL이며 정책·독립 리뷰·명시적 구현 승인이 필요하다. 실운영은 별도 신원/MFA/양측 상실 복구/P8/실행 승인도 필요하다.
- Checks still required: 이번 갱신의 V0, 원격 checkpoint, Draft PR 네 파일/최종 HEAD CI/#29 댓글 확인. 독립 리뷰와 실제 provider/DB/Storage/복구 증거는 NOT_RUN이며 미래 구현에서 별도 필요하다.

## Implementation discoveries

- 2026-10-17 후속 지시: 경로 B와 두 창립자 구조 및 범용 위임 유예는 선택되었다. #32 생성은 추적 계약 준비이며 Bootstrap/Recovery 정책이나 코드 실행 승인이 아니다. 이전 제안 댓글/Evidence의 미선택 상태는 당시 이력으로 보존한다.
- 2026-10-17: 원격 main은 예상 SHA와 일치한다. 최초 로컬 `chore/28-post-merge-state` HEAD 68baa3bf8f0128e92a4be3ffb3fc2730882d4a67은 main과 동일한 tree이지만 서로 다른 commit이다. 원래 브랜치를 보존하고 확인한 main에서 문서 브랜치를 생성했다.
- 2026-10-17: 041/042/044와 기존 서비스/화면은 각 업무 capability를 직접 확인한다. 미래 권한관리 UI gate는 네 기존 업무의 비활성화 장치가 아니다.
- 2026-10-17: 042의 sanction 대상은 capability 보유자이면 거부된다. 기존 제재 화면으로 두 창립자를 긴급 차단할 수 있다고 가정하지 않는다. 004의 탈퇴 RPC에는 마지막 관리자 수 검사가 없다.
- 2026-10-17: `capability_manager` 및 앱 MFA 집행은 현재 소스에 구현되어 있지 않다. 044의 일반 관리자 폼 helper allowlist는 세 legacy 업무 전용이며 새 권한관리 API로 사용할 수 없다.
- 2026-10-17: 인증 증빙 경로는 현재 60초 Signed URL로 redirect한다. 기존 발급 URL까지 차단되는지 정적 조사로 입증할 수 없으며 격리 검증과 필요 시 별도 범위 승인이 필요하다.

체크포인트 State는 **계획 문서의 검토 상태**다. Stage B 구현 완료·정책 승인·독립 REVIEW PASS·Production 준비 완료를 의미하지 않는다.
