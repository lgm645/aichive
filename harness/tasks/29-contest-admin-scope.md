# Task #29: 대회용 관리자 범위 분석과 구현 계약 제안

**CONTEST_ADMIN_SCOPE_PROPOSED — 계획만 승인됨. 경로 선택·구현 승인이 아니다.**

## Contract

- Issue: https://github.com/lgm645/aichive/issues/29
- Product requirement/decision: [SPEC D-17](../../docs/product/SPEC.md#d-17--관리자-capability와-책임), [Epic #27](https://github.com/lgm645/aichive/issues/27), Issue #29의 기존 보안 원칙 및 2026-10-17 사용자의 계획 전용 요청.
- Outcome: 전체 Stage B와 대회용 최소 운영을 실제 코드에 근거해 비교하고, 추천 범위·미승인 정책·보안 수용 기준·하위 Issue 초안·검증 계획을 사람이 검토할 수 있는 문서로 제공한다. 이번 계약은 구현 작업의 승인 계약이 아니다.
- Base commit: 6dc69f2ea96b558cf10bdfec9f5d4a6717e1b73e
- Dependencies: CLOSED/completed Issue #28, merged PR #30/#31, 보존 대상 Migration 001–044, Issue #29의 미확정 Bootstrap/Recovery 정책.
- Allowed modification areas: 이 Task, 대응 Evidence, `docs/exec-plans/29-contest-admin-scope.md`, `docs/exec-plans/29-contest-admin-issue-drafts.md`만. 문서 전용 브랜치/체크포인트와 승인된 Issue #29 분석 댓글.
- Forbidden modification areas: 애플리케이션·테스트·SQL·기존 Migration/hash inventory·설정·의존성·lockfile·workflow·SPEC·PROJECT_STATE·기존 Stage A 계약/증거/리뷰; 실제 DB·사용자·권한·MFA·Storage·운영 환경·Production·notice_all. 새 Issue, PR, merge, release, Issue 종료, 브랜치 삭제, 실제 scraping 금지.
- Non-goals: 코드 구현, 새 역할/master_admin, 일반 UI의 최고 권한 부여/회수, 실제 계정 신원 확인/권한 설정, 학생회·학과사무실 임명/자동 승계, D-09 관리자 확인 구현, 감사 영구 보존 정책 확정.
- Acceptance criteria:
  - AC-1: 실제 원격 main, Issue #27/#28/#29 상태, 로컬 작업 트리/브랜치와 Migration 001–044를 확인하고 정확한 근거를 기록한다.
  - AC-2: B-1 일반 위임·회수와 B-2 Bootstrap/Recovery를 분리하여 A/B의 코드·DB·테스트·운영 절차 및 제외 범위를 비교한다.
  - AC-3: 두 서로 다른 개인 계정 각각의 명시적 다섯 capability, 총 10개 연결이라는 확정 방향과 미확정 실행 정책을 구분한다.
  - AC-4: 기존 네 업무 화면/권한 검사의 재사용 근거, 즉시 활성화 효과, 새로 필요한 보안 경계와 최소 도구를 구체적으로 제시한다.
  - AC-5: 신원/MFA, 원자성, 감사, 1회 실행/replay, self-grant, 전체 관리자 차단, 마지막 관리자/탈퇴, 양측 접근 상실 Recovery 및 Stage A 회귀를 누락하지 않는다.
  - AC-6: 인간 승인 대기 정책 P1–P8, 미생성 하위 Issue 초안, 독립 리뷰·CI·격리 검증 계획을 제공한다. 두 창립자의 공동 확인을 외부 독립 2인 승인으로 기술하지 않는다.
  - AC-7: 변경은 승인된 문서만이며 V0 확인을 기록한다. 가능하면 Issue #29에 제안 댓글을 남기되 본문의 미결 정책/상태는 수정하지 않는다. 최종 상태 보고 후 STOP한다.
- Required verification: 문서/링크/범위 자체 점검, `git diff --check`, Node `.node-version`과 안전한 memory DB 환경에서 `npm ci --no-audit --no-fund`, `npm run check:harness`; 원격 SHA/API 및 기존 main CI 읽기 확인. 이번 문서 작업의 새 런타임·실제 DB·MFA·독립 보안 검증은 NOT_RUN. 미래 구현 검증은 ExecPlan에 별도 명시한다.
- Approval boundaries: 경로 B는 추천일 뿐 선택되지 않았다. P1–P8의 관련 결정, 구현 하위 Issue 생성과 계약 확정은 추가 인간 지시가 필요하다. Production Bootstrap·실계정 IDs·비밀·배포·DB 쓰기는 별도 승인이다. 새 privileged API나 일반 위임 UI를 이번 문서로 승인하지 않는다.
- ExecPlan: ../../docs/exec-plans/29-contest-admin-scope.md
- Evidence: ../evidence/29-contest-admin-scope.md

## Checkpoint

- State: ready-for-review
- Branch: chore/29-contest-admin-scope
- Last remote checkpoint SHA: ed6e85a24a48d291ec4187e939e87dda7a6463f4 (문서 4개 push 후 git ls-remote 일치). 원격 main은 6dc69f2ea96b558cf10bdfec9f5d4a6717e1b73e 그대로다. 이 메타데이터 갱신 뒤 최신 SHA는 branch와 Issue 댓글에서 확인한다.
- Last verified commit SHA: ed6e85a24a48d291ec4187e939e87dda7a6463f4 (정확한 문서 HEAD에서 Harness15계약·52fixtures, clean diff/status, main 대비 문서 4개만 추가 확인. 새 runtime/독립 보안 검증 아님).
- Last completed milestone: 경로 A/B 비교·코드 근거·보안 수용 기준·P1–P8·미생성 하위 Issue 초안 및 문서 V0 완료; 원격 문서 체크포인트와 Issue #29 제안 댓글 등록/read-back 일치 확인.
- Next exact action: 이 체크포인트 메타데이터만 저장하고 최종 원격 SHA/댓글 참조를 확인한 뒤 CONTEST_ADMIN_SCOPE_PROPOSED로 보고하고 STOP. 추가 지시 없이는 Issue 생성·구현·Migration·PR·Production으로 진행하지 않는다.
- Blockers: 분석 제안 작성의 차단 사유는 없음. 구현/실운영은 경로 선택 및 관련 P1–P8 미승인, 실계정 신원/MFA 미검증, 양측 접근 상실 복구 미입증으로 진행 불가.
- Checks still required: 마지막 메타데이터 diff/원격 SHA 확인만 남음. 계획 브랜치 CI·runtime·독립 리뷰는 NOT_RUN이며 실행 계획만 제공. 미래 구현은 관련 정책 승인 뒤 새로운 exact-SHA CI·격리 provider/HTTP/브라우저/복구 검증·독립 리뷰가 모두 필요하다.

## Implementation discoveries

- 2026-10-17: 원격 main은 예상 SHA와 일치한다. 최초 로컬 `chore/28-post-merge-state` HEAD 68baa3bf8f0128e92a4be3ffb3fc2730882d4a67은 main과 동일한 tree이지만 서로 다른 commit이다. 원래 브랜치를 보존하고 확인한 main에서 문서 브랜치를 생성했다.
- 2026-10-17: 041/042/044와 기존 서비스/화면은 각 업무 capability를 직접 확인한다. 미래 권한관리 UI gate는 네 기존 업무의 비활성화 장치가 아니다.
- 2026-10-17: 042의 sanction 대상은 capability 보유자이면 거부된다. 기존 제재 화면으로 두 창립자를 긴급 차단할 수 있다고 가정하지 않는다. 004의 탈퇴 RPC에는 마지막 관리자 수 검사가 없다.
- 2026-10-17: `capability_manager` 및 앱 MFA 집행은 현재 소스에 구현되어 있지 않다. 044의 일반 관리자 폼 helper allowlist는 세 legacy 업무 전용이며 새 권한관리 API로 사용할 수 없다.
- 2026-10-17: 인증 증빙 경로는 현재 60초 Signed URL로 redirect한다. 기존 발급 URL까지 차단되는지 정적 조사로 입증할 수 없으며 격리 검증과 필요 시 별도 범위 승인이 필요하다.

체크포인트 State는 **계획 문서의 검토 상태**다. Stage B 구현 완료·정책 승인·독립 REVIEW PASS·Production 준비 완료를 의미하지 않는다.
