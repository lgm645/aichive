> **2026-10-18 현재 기준:** 아래 A 초안은 [Issue #32 Task](../../harness/tasks/32-security-policy-contract.md), [ADR 0003](../decisions/0003-contest-admin-security-policy.md), [세부 ExecPlan](32-security-policy-contract.md)으로 구체화했다. P1–P6/P8 기본 정책 승인, P7 유예 유지. 상태는 `POLICY_BASELINE_APPROVED_IMPLEMENTATION_BLOCKED_PENDING_DESIGN_REVIEW`이며 코드 구현은 별도 승인 전까지 차단된다. PR #33은 병합되었고 아래의 미승인/Draft/계약 미생성 문구는 당시 이력이다. **기존 A/B/C 및 공통 재개 지침은 원문 보존**이며 B/C Issue를 추가 생성하거나 범용 B-1 정책을 확정하지 않는다.

# Issue #29 하위 작업 계약 — A는 #32, B/C는 미생성 초안

**PATH B SELECTED / A: #32 IMPLEMENTATION_BLOCKED_PENDING_POLICY_APPROVAL / B·C: NOT CREATED**

문서 변경은 [Docs-only Draft PR #33](https://github.com/lgm645/aichive/pull/33), 선택 기록은 [#29 체크포인트](https://github.com/lgm645/aichive/issues/29#issuecomment-6234564818)로 추적한다. PR은 Draft 유지이며 구현 승인을 포함하지 않는다.

[범위 분석](29-contest-admin-scope.md)과 그 P1–P8/S-01–S-14가 근거다. 2026-10-17 후속 지시로 경로 B와 두 공동 창립자 구조, B-1 유예가 선택되었다. 초안 A만 [Issue #32](https://github.com/lgm645/aichive/issues/32)로 생성하여 #29에 연결했다. A/B/C는 문서 식별자다. B/C는 생성하지 않았다. 이번 문서 네 개의 Docs-only Draft PR만 승인되었으며 코드·Migration·실계정·Production은 승인되지 않았다.

## 계약 초안 A — 대회용 B-2 / Issue #32

**생성한 Issue:** [#32 — security(admin): provision two contest founders with audited bootstrap and emergency recovery](https://github.com/lgm645/aichive/issues/32). **상태:** `IMPLEMENTATION_BLOCKED_PENDING_POLICY_APPROVAL` (본문의 작업 계약 상태; 구현 승인이 아님).

**Parent:** Issue #29, Epic #27. **기준 후보:** main `6dc69f2ea96b558cf10bdfec9f5d4a6717e1b73e`; 착수 시 재확인.

**목적:** 서로 다른 두 개인 개발자 계정 각각에 다섯 capability를 통제된 방식으로 설정하고, 기존 네 업무를 이용하면서 탈취·권한 상실·탈퇴를 안전하게 처리한다. 경로 B의 제품 범위를 최소화하지만 보안 기준은 유지한다.

**구현 시작 전 gate:** 경로 B 및 P7의 B-1 유예는 선택 완료다. P1–P6, P8의 모델/접근 최소화·삭제 가능성, 정확한 코드·DB·도구 범위와 필요한 ADR은 승인 대기다. 독립 설계 리뷰와 명시적 사용자 구현 승인 후 별도 `feat/32-<slug>` 및 `harness/tasks/32-<slug>.md` 계약으로 시작한다. 향후 최초 실행은 승인된 격리 합성 환경에 한정하며, 지금은 그 실행도 하지 않는다. 실계정/Production 승인과 분리한다. 단계별 추천안/대안은 [계획 10절](29-contest-admin-scope.md#10-단계별-인간-결정--추천안과-대안도-미승인)을 따른다.

**Allowed 후보:** 새 forward Migration 045+(착수 시 다음 번호), 새 hash entry; `src/auth`/`src/admin`/`src/platform/auth`의 최소 MFA·hold·lifecycle·operator 경계; 기존 기능별 gate/증빙 전송에 필요한 승인된 변경; 기존 account/MFA/탈퇴 안내와 최소 route; 운영 전용 도구/runbook; 관련 tests와 Task/Evidence/ExecPlan. exact path allowlist는 승인 때 확정한다.

**Forbidden:** 001–044/hash 변경, shared account/master_admin/ID bypass, 일반 UI/API root grant/revoke, 범용 위임·승인자 관리 UI, 자유 계정 열거, Stage A 관리자 대상 제재 허용으로 우회, 기존 ordinary member/owner 권리 완화, source/notice/collector 계약 변경, production/notice_all/실사용자 grant, 기존 증거/backup 삭제, 미승인 dependency/workflow 변경.

**수용 기준 초안:**

1. [범위 분석 S-01–S-14](29-contest-admin-scope.md#6-필수-보안-수용-기준과-위협-모델)를 모두 계약에 포함한다. 특히 두 개인·각 MFA·10개 명시 grant가 합성 환경에서 확인된다.
2. Bootstrap은 grant 10개/행별 감사/batch/consumed가 원자적이다. 동시 실행·부분 실패·응답 유실·payload 변경·백업 복원 뒤 replay를 거부한다.
3. 기존 네 업무 화면·정상 RPC는 사용 가능하되, 숨겨진 권한관리 UI 상태와 무관하게 모든 보호 경로의 MFA/live authority가 집행된다.
4. 한 명/두 명/마지막 관리자에 대한 전체 관리자 차단과 안전한 Recovery를 실제로 관측한다. root 한 행 회수나 session logout만으로 차단 완료 처리하지 않는다. 과거 Signed URL/이미지 경계가 입증되지 않으면 BLOCKED다.
5. 일반 UI에서 자기/상대 root 및 보호된 창립자의 업무 권한을 바꿀 수 없다. restricted/withdrawn 상태를 Recovery가 자동 해제하지 않는다. 새 권한관리 인터페이스는 존재하지 않는다.
6. 마지막 관리자 및 두 명 동시 탈퇴/cleanup에 승인된 처리가 적용되고 창립자 본인의 탈퇴권과 일반 사용자의 탈퇴/기존 self-remedy는 유지된다. 두 앱 계정 모두 잃은 합성 rehearsal이 성공하기 전 운영 준비 완료를 주장하지 않는다.
7. 001–044와 Stage A/044 ABA/Vault/Policy B 회귀, 새 schema recovery, 최소 DTO/감사 불변성, exact-SHA CI 및 새로운 독립 리뷰가 확인된다. 기존 historical FAIL은 보존한다.

**검증:** `.node-version` + safe memory quality checks, 새 격리 Supabase/PostgreSQL·HTTP·390/320 브라우저, 실제 MFA/Storage·두 실행자 동시성·backup/provider/external-receipt 복구 matrix. 구체적 명령과 증거 형식은 [계획 8절](29-contest-admin-scope.md#8-구현-순서격리-검증독립-리뷰-계획).

**정지점:** 현재는 Issue 생성까지의 계약 초안이며 **착수하지 않는다**. 독립 설계 리뷰·정책·사용자 승인 이후 구현하고, 구현 결과에는 별도의 독립 코드/행동 리뷰와 exact-HEAD CI가 필요하다. merge·release·실계정 권한 부여는 각 승인 gate를 따른다. #32 생성 자체로 그 gate를 해제하지 않는다.

## 초안 B — 정식 운영 B-1 일반 capability 위임·회수

**제목 후보:** `feat(admin): delegate and revoke ordinary capabilities with governed target confirmation`

**의존성:** #29 정책 및 B-2 기반의 승인/검증. P7의 peer/self-removal·대상 자격/동의·확인 방법·감사 접근·dual-control 필요 여부를 먼저 결정한다.

**목적/범위 후보:** `capability_manager` 보유자가 승인된 일반 대상에게 네 업무 capability만 최소 권한으로 부여/회수한다. 최소 대상 확인 DTO·MFA·사유·미리보기/확인·immutable audit·버전/경합/idempotency·접근 가능한 관리 UI를 추가한다. 다단계 조직/승인자 관리 제품은 실제 운영 필요와 별도 승인 없이는 제외한다.

**필수 경계:** self-grant/self-elevation·임의 capability 금지. `capability_manager`는 부여/회수 모두 일반 UI/API 금지. root 보유자/보호된 창립자를 ordinary capability 변경 대상으로 받아 최고 권한을 간접 박탈하는 경로 금지. 기존 restriction/hold/withdrawal·MFA·last-manager 경계를 우회하지 않는다. 학생회/학과사무실 직책에 따른 자동 임명/승계는 미승인이다.

**AC 후보:** explicit allowlist, live actor/subject/authority version, 비열거성 대상 확인, cross-capability/no-proof exposure, 원자적 감사와 새 operation ID, 실제 경쟁/old-session/replay/ABA·관리 UI 390/320·전체 회귀·exact-head CI·독립 리뷰. 원래 #29의 보안 원칙과 S-04/S-05/S-08/S-11–S-14를 확장한다.

**비범위:** root Bootstrap/Recovery를 일반 UI로 이전, blanket PII 조회, 조직 승계 자동화, 별도 미승인 운영자 신뢰 모델, 실제 운영 grant. **현재는 후속 초안이며 생성/구현 승인 없음.**

## 초안 C — 실제 운영 전 감사·복구·릴리스 준비

**제목 후보:** `ops(admin): approve audit lifecycle and prove recovery before real operation`

**목적:** 대회 시연과 실사용자 운영을 구분하고, P8 및 운영자·배포환경·백업복원의 실제 준비를 확인한다. B-2 필수 복구 기능/합성 rehearsal의 누락을 여기로 넘기지 않는다.

**결정/산출물 후보:** audit/승인·외부 consumed receipt의 보존/폐기·열람/탈퇴 연결/백업 관리 책임, 환경별 운영자 identity/MFA/자격 분리, 양측 상실·operator 상실의 복구 수단과 승인 체계, 실제 topology의 proof/image/CDN 검증·사고 대응 runbook·최소 감사 검토 절차, 명시적인 release/real-account bootstrap 승인 문서.

**AC 후보:** P8를 임의 영구 보존으로 대체하지 않고 인간이 확정; 복원된 DB/identity/MFA/외부 원장의 불일치 처리와 old-request 거부 검증; 운영 책임자와 복구 접근의 실제 가용성 확인; 승인된 배포환경에서만 실행하고 결과를 정확한 release SHA에 연결. 준비되지 않은 항목이 있으면 Production 준비 완료 금지.

**gate:** 이 초안은 Production 접근 권한을 부여하지 않는다. 실제 대상·실계정·비밀·migration·Storage·권한 부여·배포는 실행 직전 별도 명시 승인. 학생회·학과사무실 실제 관리자 지정/자동 승계는 독립 제품·운영 정책 Issue로 추가 결정한다.

## 공통 재개 지침

보고 후 사용자의 추가 지시를 기다린다. #29의 body에 미결 정책을 APPROVED로 바꾸지 않는다. #32만 생성했으며 B/C를 추가 생성하지 않는다. #32의 별도 Task/Evidence/ExecPlan과 구현 branch는 정책·독립 리뷰·구현 승인 후 만든다. 이 초안의 scope 후보를 자동 확정하거나 이 문서 브랜치에서 구현하지 않는다. 이번 Docs-only PR은 Draft로 유지하고 ready/merge 하지 않는다.
