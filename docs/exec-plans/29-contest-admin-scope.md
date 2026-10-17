> **2026-10-18 후속 승인:** P1–P6/P8의 구현용 기본 정책은 [ADR 0003](../decisions/0003-contest-admin-security-policy.md)으로 승인되었다. 현재 #32 상태는 `POLICY_BASELINE_APPROVED_IMPLEMENTATION_BLOCKED_PENDING_DESIGN_REVIEW`이며, [새 Task](../../harness/tasks/32-security-policy-contract.md)와 [세부 ExecPlan](32-security-policy-contract.md)을 따른다. 독립 설계 리뷰 후에도 별도 사용자 코드 구현 승인이 필요하다. 실운영 P8·실제 Recovery 자격/책임·Production은 미확정이다. PR #33은 main `66d7684e0efa88d60423f2a5f1a2181e0f968690`에 병합되었다. **아래는 PR #33 당시의 역사적 계획·미승인·Draft 기록을 그대로 보존한 본문**이며 새 정책 승인이나 설계 PASS를 소급 적용하지 않는다.

# Issue #29 — 경로 B 선택과 대회용 관리자 구현 준비

**PATH_B_SELECTED · 2026-10-17 KST · IMPLEMENTATION_BLOCKED_PENDING_POLICY_APPROVAL**

[계획 작업 계약](../../harness/tasks/29-contest-admin-scope.md) · [관측 증거](../../harness/evidence/29-contest-admin-scope.md) · [#32 계약 및 미생성 B/C 초안](29-contest-admin-issue-drafts.md) · [Issue #29](https://github.com/lgm645/aichive/issues/29)

추적: [구현 차단 Issue #32](https://github.com/lgm645/aichive/issues/32) · [Docs-only Draft PR #33](https://github.com/lgm645/aichive/pull/33) · [#29 경로 선택 체크포인트](https://github.com/lgm645/aichive/issues/29#issuecomment-6234564818). PR #33은 main 대상 문서 네 개만 포함하며 Draft를 유지한다.

## 1. 추천과 승인 상태

**사용자가 경로 B를 최종 구현 방향으로 선택했다.** 두 개발자가 기존 네 업무 화면을 사용하도록 준비하고, 범용 권한 위임·회수 UI/API·일반 관리자 임명과 승인자 관리 제품은 후속으로 분리한다. 다만 Bootstrap·전체 관리자 긴급 차단·안전한 Recovery·마지막 관리자/탈퇴 경계는 대회용에서도 구현·검증 대상이다. 권한 테이블에 10행을 추가하는 작업만으로 끝낼 수 없다.

이번 후속 승인은 **경로 B 선택, 두 공동 창립자 구조, B-1 유예, 네 문서 갱신·하위 Issue 하나·Docs-only Draft PR 준비**다. [Issue #32](https://github.com/lgm645/aichive/issues/32)를 `IMPLEMENTATION_BLOCKED_PENDING_POLICY_APPROVAL` 계약 초안으로 생성했다. 코드·Migration·합성 계정 실행·실제 권한 부여·Production은 승인되지 않았다. 최초 제안의 `CONTEST_ADMIN_SCOPE_PROPOSED`와 미생성 기록은 당시 Evidence/댓글로 보존한다.

승인된 운영 방향은 **서로 다른 두 개인 개발자 계정이 동등한 공동 최고 관리자이며, 각 계정에 아래 다섯 capability를 명시적으로 연결한다**는 것이다. 신원·MFA가 실제 확인되었다는 뜻은 아니다. 실계정 ID/이메일·비밀은 이번 문서에 수집하지 않는다. 아래 구현 수단과 P1–P8의 미결 선택은 추천이며 확정값이 아니다.

| 각 계정의 명시적 capability | 목적 |
| --- | --- |
| `capability_manager` | 최고 권한의 관리 경계를 나타내는 명시적 capability. B에서는 일반 위임 API/UI를 제공하지 않으며 기존 업무 권한을 대신하지 않는다. |
| `verification_reviewer` | 인증 심사와 허용된 목적의 증빙 열람 |
| `notice_source_manager` | 출처 요청·metadata·상태·신규 회원 기본 출처 관리 |
| `qna_moderator` | 신고·숨김/복구·재검토 등 기존 moderation |
| `account_sanction_manager` | Stage A의 일반 사용자 경고·활동 제한·이의 검토 |

목표는 **2명 × 5개 = 10개 연결**이다. 새 `master_admin`, capability 검사를 건너뛰는 계정 ID 특례, 직책·학생 인증에 따른 자동 관리자 권한은 만들지 않는다. 학생회·학과사무실 임명/자동 승계는 정식 운영 결정 이후 별도 작업이다. D-09 관리자 확인·평가 무효화는 기존 네 업무에 포함되지 않으며 이번 추천으로 새로 구현하지 않는다.

## 2. 확인한 기준과 실제 재사용 지점

원격 `main`은 `6dc69f2ea96b558cf10bdfec9f5d4a6717e1b73e`. Issue #27 OPEN, #28 CLOSED/completed, #29 OPEN이며 #29의 Bootstrap/Recovery gate는 유지된다. PR #30은 Stage A 구현, #31은 main 상태 문서의 merge다. 현재 main [CI 38978592884](https://github.com/lgm645/aichive/actions/runs/38978592884)는 동일 SHA에서 completed/success로 읽었다. 기존 독립 리뷰와 현재 CI의 귀속은 [Evidence](../../harness/evidence/29-contest-admin-scope.md)를 따른다.

아래는 해당 main의 **정적 조사** 결과다. 새 브라우저/DB 실험이나 운영 가능성 증명이 아니다.

| 재사용 대상 | 현재 소스/인터페이스 | 재사용 범위와 추가 경계 |
| --- | --- | --- |
| 계정 신원/수명주기 | [account.ts](../../src/auth/account.ts), [001](../../supabase/migrations/202610070001_auth_account_profile.sql), [004](../../supabase/migrations/202610070004_confirmed_identity_guards.sql) | `auth.users.id`와 안정적인 `accounts.account_id` 연결, 이메일 확인·active/withdrawn 판정. 닉네임/이메일 문자열만으로 대상을 고르지 않는다. 사람의 신원·MFA를 대신하지 않는다. |
| 기존 capability 저장/집행 | [041](../../supabase/migrations/202610130041_account_sanction_guards.sql) | `(account_id, capability)` PK, `grant_version`, `sanction_version`, `unrestricted_capability_id`. stored grant와 현재 유효 권한은 다르다. |
| 인증 심사 | [verification.ts](../../src/auth/verification.ts), [reviewer 화면](../../src/app/account/verification/reviewer/page.tsx) 및 detail/actions | approve/reject/revoke, 심사 목록·증빙 권한. `has_verification_reviewer`와 `verification_reviewer_id` 집행을 유지한다. |
| 공지 출처 관리 | [management.ts](../../src/notices/management.ts), [manage 화면](../../src/app/notices/manage/page.tsx), `/notices/sources/[id]` | 요청 검토, metadata/상태, 기본 출처. `my_notice_access`/`notice_private.is_manager`와 세 mutation 재사용. crawler URL authority/기존 구독은 변경하지 않는다. |
| Q&A moderation | [moderation.ts](../../src/qna/moderation.ts), [moderation 화면](../../src/app/qna/moderation/page.tsx) | `moderate_qna_report`, `finalize_qna_hide`, `review_qna_reconsideration`, private history/증빙 집행. 기존 visibility/hide-action 및 HTTP Policy B 보존. |
| 일반 계정 제재 | [admin/sanctions.ts](../../src/admin/sanctions.ts), [운영 화면](../../src/app/admin/account-sanctions/page.tsx), [042](../../supabase/migrations/202610130042_account_sanctions.sql) | 일반 대상의 warn/retract/restrict/release·appeal. `lock_account_sanction`은 capability가 하나라도 있는 대상을 거부하므로 창립자 긴급 차단 도구가 아니다. |
| 저장 폼의 권한 세대 검증 | [admin-freshness.ts](../../src/auth/admin-freshness.ts), [044](../../supabase/migrations/202610150044_admin_mutation_freshness.sql) | 세 legacy 업무의 8개 mutation에 grant/restriction/resource precondition. 제재 업무는 042에서 별도 집행한다. 새 Bootstrap/Recovery를 자동으로 보호하지 않는다. |
| 회귀 테스트 기반 | [sanctions-regression.ts](../../tests/auth/integration/sanctions-regression.ts), [admin-freshness.ts](../../tests/auth/integration/admin-freshness.ts), 같은 폴더의 HTTP/races/browser/images/migrations | 기존 공격·동시성·백업복원 fixture 재사용. synthetic grant fixture는 실제 운영 provisioning 수단이 아니다. |

현재 `src`/Migration에 앱 MFA/AAL 집행이나 `capability_manager` 운영 API는 없다. `admin_form_context` allowlist는 세 legacy 업무만 받는다. 상위 capability를 이 helper에 추가하는 것만으로 일반 위임 시스템이 완성되지 않는다.

**핵심 활성화 차이:** 현재 네 업무 gate는 유효한 개별 grant·active·이메일 확인·unrestricted 상태를 검사한다. Bootstrap이 다섯 grant를 commit하면 기존 네 업무는 기존 조건하에 즉시 사용 가능해진다. 미래 `/admin/capabilities` 화면, 환경변수 또는 버튼만 꺼도 기존 RPC/URL/증빙 경로는 차단되지 않는다. 신규 보안 경계와 검사 코드를 먼저 배치·검증한 다음 grant하는 순서를 제안한다. 이 순서 자체도 실행 승인이 아니다.

## 3. 경로 A와 B의 실제 변경 비교

| 영역 | A — 전체 Stage B (B-1 + B-2) | B — 대회용 최소 운영 (B-2 중심) |
| --- | --- | --- |
| 일반 위임·회수 | 네 업무 capability만 허용하는 RPC/서비스, 사유·대상 확인·MFA·버전·idempotency, 승인된 peer/self-removal 규칙 | 제공하지 않음. UI뿐 아니라 일반 app/API/direct RPC 권한 변경 경로도 열지 않음 |
| UI/DTO | 관리 목록/최소 대상 확인/변경 확인/감사 열람·오류/동시성 UI 추가 | 기존 네 업무 화면 재사용. 승인된 MFA setup/challenge와 안전한 차단/탈퇴 안내만 필요한 최소 변경 후보 |
| 대상 확인 | 일반 위임 대상의 비열거성 확인과 제한된 DTO/조회 범위 추가 | 승인 manifest의 정확한 두 개인 계정만. 자유 이메일 검색·계정 목록·승인자 관리 화면 없음 |
| 공통 DB 핵심 | capability 변경 감사, operation/replay 원장, 현재성/잠금, root/last-manager 경계 | 동일 핵심 필요. 범용 위임 요청/승인 queue·계층/조직 모델은 없음 |
| Bootstrap | 원자적 2×5 초기 설정, 신원/MFA, 1회 실행, root는 operator-only | 동일. 10개 grant와 감사/완료 marker를 한 DB transaction으로 확정 |
| 긴급 차단·Recovery | 모든 업무 경계 차단 및 운영자 복구; 확장된 관리자 집합 고려 | 두 창립자에 한정한 운영 도구 및 동일한 모든 업무 차단. 양측 접근 상실 복구도 필수 |
| MFA/탈퇴/민감 읽기 | 공통 보안 보완 + 모든 위임 작업에 적용 | 공통 보안 보완은 생략 불가. 현재 탈퇴/증빙/이미지 경계를 반드시 점검 |
| 테스트 | 공통 보안 matrix + 임의 대상 조작·위임/회수·peer/self·관리 UI/감사 검색·승인 흐름 | 공통 보안 matrix + 정확한 10개 grant·운영 도구·위임 API 부재·기존 화면 회귀 |
| 운영 절차 | Bootstrap/Recovery + 상시 위임·회수·승인자 운영 교육 | 제한된 provisioning/block/recovery runbook, 보안 사건 대응·보관 책임. 범용 승인자 제품 대신 승인된 운영 기록 |
| 범위/위험 | 더 많은 endpoint·권한 변경 조합·정책·UI 검증 | 신규 제품 면적은 작아짐. 권한 루트·전 기능 차단·복구의 보안 난도는 그대로 남음 |

두 경로 모두 `capability_manager`의 **부여와 회수**를 일반 UI에서 금지한다. 다른 최고 관리자의 네 업무 권한을 차례로 제거하는 우회도 허용하지 않는다. B-1을 나중에 추가할 때 root 보유자와 보호된 창립자를 일반 대상 선택에서 제외하고, 대상의 최신 상태를 transaction 안에서 재검사해야 한다. 관련 정책이 승인되기 전 manager→manager ordinary-capability 변경도 열지 않는다.

B-1 후속 유예는 D-17의 영구 포기나 정식 MVP 완료 선언이 아니다. B-2와 정책 승인이 끝나지 않으면 실제 초기 운영도 시작할 수 없다. 일정 추정은 정책 결정과 격리 실험 전에는 고정하지 않는다.

## 4. 추천하는 새 DB·서버·운영 도구 (모두 미승인 설계 후보)

### 4.1 DB 경계

기존 001–044와 hash entry는 불변이다. 구현 승인 후 **당시 다음 번호(현재 기준 045+)**의 forward-only Migration을 사용한다. Migration에는 실제 계정 grant를 넣지 않는다. schema 설치와 별도 승인된 provisioning은 독립 단계다.

| 후보 구성 | 최소 역할 |
| --- | --- |
| 비공개 security operation 원장 | 환경/project 식별, operation ID·종류, 고정 payload digest, 대상 두 account ID, allowlist/version, 승인 증거 참조, 상태·receipt. Bootstrap 완료가 있는 환경은 재실행 불가; Recovery는 별도 사건 ID/승인으로 수행 |
| 비공개 immutable capability/security audit | actor 또는 operator 식별자, actor 유형, target, 정확한 capability/action, 사유, 시각, 이전/새 grant·restriction/security version, operation ID와 승인 참조. Bootstrap은 batch와 10개 연결 각각 추적 |
| 관리자 접근 차단 상태 | 제안: 일반 사용자 제재와 별개인 **deny-only** 보안 hold/epoch. 모든 관리자 gate가 읽고, 어떤 capability도 추가하지 않음. 일반 제재 Boolean과 서로 대체하지 않음 |
| root/마지막 관리자 안전장치 | root membership의 변동·차단·탈퇴를 직렬화하는 singleton/advisory 등 전역 잠금, 그 안에서 live 계정·현재 grant·제한/hold 상태 재확인. 단순 `COUNT(*)`만으로 접근 가능성 증명 금지 |
| 좁은 operator procedure | 승인된 manifest/사건만 처리하는 Bootstrap·차단·Recovery entry. SQL 문자열/자유 capability·임의 대상 입력을 실행하지 않음. 실행 역할은 앱 runtime 역할과 분리하는 안을 우선 검토 |

새 테이블은 비노출 private schema에 두고 RLS와 GRANT를 함께 검증한다. public/anon/authenticated 및 기존 일반 server `service_role`에 새 privilege-root procedure의 기본 EXECUTE/직접 DML을 주지 않는다. 운영 전용 역할은 명시된 함수에 한정하고 table owner/superuser를 평상시 앱 권한으로 사용하지 않는다. `SECURITY DEFINER`는 고정된 빈 search_path/완전 수식 이름, 고정 allowlist·bounded input·최소 DTO를 갖춘다. PostgREST lock을 취하는 RPC의 `VOLATILE` 조건과 구 signature/overload의 EXECUTE 차단도 검증한다.

여기서 운영 전용 DB 실행 주체는 앱의 새 최고관리자 role이 아니다. 기존 네 업무 검사를 우회하는 경로를 주지 않는다. DB owner/superuser 자체의 탈취까지 DB trigger만으로 감사 불변성을 보장할 수 있다고 주장하지 않으며, 운영 자격 격리·외부 최소 receipt·침해 후 복구를 신뢰 모델에 포함한다.

기존 업무 기능을 복제하지 않는다. hold/MFA 적용 시 **041 `unrestricted_capability_id`, 044 `admin_form_context`/`require_fresh_admin`, 042 `lock_account_sanction`, service-only `begin_qna_evidence_delivery`/`revalidate_qna_evidence_delivery`** 등 직접 검사 경로까지 전수 연결한다. 공통 helper 하나만 고쳤다고 전체 적용을 주장하지 않는다.

권한 변경은 관련 계정 행을 UUID 순서로 먼저 잠그고 capability→restriction 및 기존 resource lock과의 일관성을 확인한다. 041 읽기, 042 제재, 044 mutation의 잠금 차이를 실제 PostgreSQL로 검증한다. root 수 변화의 전역 잠금은 모든 관련 entry에서 동일 순서로 획득한다. 이미지 permit을 잡고 account를 기다리는 경로가 있으므로, 차단 transaction이 account를 쥔 채 permit 종료를 역순으로 기다리는 구조는 금지한다. 이런 정확한 잠금 그래프는 구현 전 세부 설계/리뷰 산출물이다.

### 4.2 Bootstrap 절차의 제안

1. 승인된 대상 환경을 식별한다. 두 개인의 신원과 계정 소유, 서로 다른 `auth_user_id`/`account_id`, 이메일 확인·active·unrestricted·hold 없음, 각자의 MFA challenge 성공을 확인한다. 본인 진술·닉네임·단순 UUID·MFA 등록 여부만으로 완료 처리하지 않는다.
2. 두 대상·정확한 다섯 capability·환경·nonce/operation ID·payload digest·승인 참조·제한된 유효시간·예상 사전 상태를 고정한 manifest를 검토한다. 실제 값과 인증 비밀은 공개 문서/GitHub에 넣지 않는다. 창립자 두 명의 공동 확인은 **수혜 당사자의 공동 확인**으로 기록한다. 외부 독립 승인자 두 명이 있다고 쓰지 않는다.
3. 도구의 prepare/dry-run은 쓰기 없이 사전 조건과 **기존 네 업무가 활성화되는 효과**를 표시한다. 기존 root나 예상 외 grant/부분 설정이 있으면 충돌로 중단한다. 기존 권한을 덮어쓰거나 삭제하여 10개를 맞추지 않는다.
4. 안전 경계를 먼저 배치한 뒤, 승인된 operator 자격으로 단일 transaction을 실행한다. live 신원 binding/승인 현재성 재확인 → 초기 상태/원장 잠금 → 정확한 두 계정의 10개 grant → 행별 audit와 batch receipt → consumed marker를 함께 commit한다. 중간 실패는 권한/감사/marker가 모두 rollback된다. provider MFA 확인은 DB transaction 밖이므로 DB와 자동으로 원자적이라고 주장하지 않고, 서버가 검증한 짧은 수명의 대상·환경·작업 binding 증거와 factor 변경 시 무효화 방식까지 P1/P2에서 승인받는다.
5. 응답 유실은 같은 operation ID의 receipt를 읽어 판별한다. 같은 ID/같은 payload는 재부여 없이 기존 결과만, 같은 ID/다른 payload와 새 ID의 두 번째 Bootstrap은 거부한다. 삭제→재부여나 `ON CONFLICT`만으로 replay를 처리하지 않는다. 동시 실행은 한 번만 성공한다.
6. commit 뒤 두 계정 각 다섯 grant와 실제 네 업무의 허용/거부를 격리 환경에서 관측한다. 운영자 자격/실행 접근을 폐쇄하고 감사 receipt를 보존한다. 비상시에는 Bootstrap marker를 지우지 않고 Recovery를 사용한다.

원자성은 DB grant/audit/원장에 대한 요구다. 두 사람의 실세계 확인, provider MFA, 비밀 발급, 외부 증거 저장을 하나의 DB transaction으로 포장하지 않는다. 이전 DB 백업에는 consumed marker가 없을 수 있으므로 **DB 외부의 제한된 승인/실행 receipt와 복원 세대 대조** 없이 오래된 manifest를 다시 허용하지 않는다. 백업 복원 후 격리 상태에서 소비 기록을 대조하고 새 Recovery 승인으로 재개한다.

| Bootstrap 수단 대안 | 장단점 / 평가 |
| --- | --- |
| 고정 manifest를 받는 운영 전용 CLI + 좁은 procedure | 추천 후보. 대상·환경·현재성·receipt를 기계적으로 확인하기 쉽다. 별도 자격 분리와 도구 검증이 필요하며 보유자 신뢰 정책은 P1/P2에서 결정한다. |
| 검토된 transaction SQL/runbook을 제한된 operator가 실행 | 별도 UI를 줄일 수 있으나 수동 대상 오류/재실행 위험이 커진다. 같은 DB 원장·원자 감사·allowlist·MFA binding·replay 검사 없이는 대안으로 인정하지 않는다. 임의 INSERT 10회는 불가다. |
| 일반 앱의 root 부여/회수 버튼 또는 숨겨진 API | 사용자 방향과 #29 원칙에 어긋나므로 선택 대상에서 제외한다. |

### 4.3 MFA와 모든 관리자 기능 차단

MFA는 등록과 현재 세션의 실제 2차 인증 성공을 구분한다. Supabase는 세션 JWT의 `aal`과 challenge/verify API를 제공하며 앱/서버/DB가 이를 집행해야 한다. 이 사실은 현재 AICHIVE에 집행이 있다는 뜻이 아니다. [공식 MFA 문서](https://supabase.com/docs/guides/auth/auth-mfa)

제안은 두 창립자의 provisioning/Recovery뿐 아니라 관리자 보호 요청에도 검증된 AAL2와 계정의 현재 보안 상태를 적용하는 것이다. factor 제거·비밀번호 복구·오래된 AAL2 token·session revocation 실패를 시험한다. 정확한 factor 유형·확인 유효시간·reset/unenroll 정책은 P1/P3 승인 대기다. verified JWT가 아닌 클라이언트 `mfa=true`, 앱 메타데이터 또는 UI 표시를 권한 근거로 쓰지 않는다. 최소 enrollment/challenge UI와 서버 어댑터가 새로 필요할 수 있으며 범용 권한 UI와 구분한다.

탈취 대응에서 `capability_manager` 한 행 회수나 권한관리 화면 숨김은 충분하지 않다. 제안한 hold는 다섯 capability의 **행을 보존하면서 효력**을 차단한다. 네 업무의 읽기·쓰기·queue·증빙/이미지·직접 RPC·일반 UI·새 operator-root 작업을 대상으로 한다. 이미 operationally restricted인 관리자는 hold 해제나 Recovery로 제한을 우회하지 못한다. 일반 제재 해제와 사고 복구는 별도 권한·기록이다.

hold 설정/해제 및 권한 복구 때 저장 폼의 ABA가 생기지 않도록 grant/restriction 또는 승인된 security epoch를 회전시킨다. 042의 capability-transition trigger와 sanction-state version 정합성을 보존한다. 기존 세션/refresh token 폐기만으로 DB 집행을 대체하지 않고, provider 폐기 실패 중에도 DB hold가 먼저 유효해야 한다. 외부 operator는 앱 계정의 hold를 우회해 정상 관리자 행위를 하지 않고, 별도 검증된 복구 절차만 수행한다.

**민감 읽기 범위는 추가 검증 gate다.** [인증 증빙 route](../../src/app/account/verification/proof/%5Bid%5D/route.ts)는 [signer](../../src/platform/auth/verification-storage.ts)에서 만든 [60초 Signed URL](../../src/platform/auth/verification-config.ts)로 redirect한다. 이미 발급한 URL의 새 원본 요청은 앱 gate를 다시 통과한다고 가정할 수 없다. 새 발급 차단·TTL 만료 대기만으로 즉시 전 기능 차단 PASS를 주지 않는다. 격리 Storage에서 실제 거부를 입증하지 못하면 제한된 인증 증빙 server proxy/기존 URL 폐쇄를 별도 승인된 보완 범위로 제시한다. 이는 기존 Q&A Vault와 목적·retention이 다른 자료이므로 Q&A 저장소로 임의 통합하지 않는다.

Q&A의 승인된 HTTP Policy B와 이미 전달된 bytes의 한계는 그대로 유지한다. 그 과거 승인을 인증 증빙이나 탈취 관리자 응답의 새로운 예외 승인으로 확대하지 않는다. 차단 완료 전 준비 중인 민감 응답과 실제 전송 시작 이후 응답의 경계는 P4에서 별도 확정하고, 완료 뒤 새 요청은 반드시 거부한다. 이 세부 기준을 증명하지 못하면 전 기능 차단/운영 준비 완료로 보고하지 않는다.

### 4.4 마지막 관리자·탈퇴·Recovery

현재 [004의 `withdraw_my_account`](../../supabase/migrations/202610070004_confirmed_identity_guards.sql)는 계정을 withdrawn으로 만들며 last-manager 검사 없이 cleanup job을 남긴다. [withdrawal.ts](../../src/auth/withdrawal.ts)는 그 뒤 provider logout을 시도한다. UI 경고만으로 병렬 탈퇴/직접 RPC/기존 세션을 막지 못한다. 저장된 root 행 수에 withdrawn/restricted/held 계정을 포함해 안전하다고 판단하면 안 된다.

- **일반 정리/탈퇴:** 두 명 고정 운영에서는 한 명 이탈도 2×5 목표 이탈이다. 제안은 관리 권한의 안전한 이전/종료를 먼저 확인하는 별도 흐름이다. 계정 탈퇴 자체를 무기한 금지하거나 D-02/D-06의 기존 권리를 자동 변경하지 않는다. 마지막 유효 관리자 탈퇴·두 명 동시 탈퇴·Auth identity 제거·자동 cleanup에 대한 처리와 일반 사용자 탈퇴 보존을 P5에서 결정한다.
- **탈취 긴급 차단:** 마지막 관리자라는 이유로 공격자의 권한을 유지할 수 없다. 명시적으로 승인된 사고 절차에서는 마지막 또는 두 계정 모두 deny 상태로 전환하고, 관리자 업무가 잠시 불가능한 안전 상태로 남을 수 있어야 한다. 정상 실수 방지와 사고 격리를 분리한다.
- **한 명 상실:** 건강한 다른 계정의 확인은 복구 증거의 일부일 수 있지만, 일반 UI에서 root/상대 권한을 생성·회수·복구하지 않는다. 별도 operator 자격·새 사건 승인·대상 재확인·MFA 재검증 후 복구한다.
- **두 명 모두 상실:** 두 앱 세션이나 두 앱 MFA에 의존하지 않는 별도 운영 제어 접근/보관된 복구 수단과 검증 절차가 필요하다. 실제 담당자·보관 방식·quorum·대체 확인자는 미선정이다. 같은 두 창립자가 별도 보관 자격을 사용한다면 앱 자격의 장애 분리이지 외부 독립 2인 승인이 아니다. 독립 외부 승인자를 택하려면 실제로 지정해야 한다.
- **복구 순서:** 사건/환경 확인 → 기존 계정 hold 및 잔여 세션/임시 operator 자격 봉쇄 → 감사/현재 상태 보존 → 본인 및 새 MFA/유효 계정 재검증 → 허용된 명시적 권한만 원자적으로 복구 → 이전 form/token/recovery request 거부 확인 → 재개 승인. restricted/withdrawn 계정을 자동 active/unrestricted로 돌리지 않는다. 새 계정 대체와 root roster 변경은 별도 승인이다.
- **백업복원:** DB backup 자체는 provider identity/MFA/session이나 외부 consumed receipt의 백업이 아니다. 삭제된 증빙 재생성·withdrawn identity 부활·과거 grant/nonce 재활성화를 금지한다. forward repair/복구 rehearsal은 합성 데이터로 시행하고, 기존 백업·볼륨을 덮어쓰지 않는다.

두 계정의 앱 로그인/MFA를 모두 사용할 수 없는 격리 실험에서 승인된 operator 경로로만 복구하고, 이전 자격은 거부되고 정상 새 자격은 작동해야 복구 가능성을 입증한 것이다. 아직 그 설계 승인·구현·실험은 없다. 실제 운영/Production 준비 완료 주장은 금지된다.

복구 자격의 보관 대안은 (a) 같은 두 창립자가 앱과 장애 원인이 분리된 운영 자격/복구 수단을 보관하거나, (b) 실제 지정된 외부 보관자·승인자를 참여시키는 것이다. (a)는 조직을 늘리지 않지만 동일 기기·계정 복구 경로에 의존하면 양측 상실 시험을 통과하지 못하며 독립 외부 승인으로 기록할 수 없다. (b)는 공통 상실 위험을 줄일 수 있지만 새로운 신뢰·개인정보·quorum·가용성 정책이 필요하다. 외부 보관자에게 앱 관리자 grant를 자동 부여하지 않는다. 둘 모두 P6 승인 전에는 선택되지 않았으며, 앱 관리자 한 명의 일반 UI 단독 복원은 대안이 아니다.

## 5. actor × capability × action matrix (제안, 미승인 경계는 닫힘)

| actor / 상태 | 기존 네 업무 | 일반 위임·회수 | root 부여/회수 | 긴급 차단/Recovery |
| --- | --- | --- | --- | --- |
| guest / 일반·인증 회원 | 자신의 일반 권리만; 관리자 거부 | 거부 | 거부 | 거부 |
| 하나의 업무 capability 보유자 | 해당 업무만, live 계정/제한/MFA 정책 충족 시 | 거부 | 거부 | 거부 |
| 두 창립자 각 5개 grant, 정상 상태 | 각 업무의 기존 목적/대상 경계 안에서 허용 | B: 없음. A: 승인된 네 capability·일반 대상만 | 일반 app/UI/API에서 모두 거부, 자기/상대 모두 포함 | 앱 관리자 권한만으로 실행 불가; 별도 operator 인증/승인이 필요 |
| `capability_manager`만 보유한 향후 계정 | 네 업무와 증빙 접근 거부 | A의 승인된 범위만; B는 없음 | 일반 UI/API 거부 | operator와 동일시하지 않음 |
| restricted / held / withdrawn / 권한 회수된 관리자 | 모든 해당 관리자 경로 거부; 저장 행이 있어도 무효 | 거부 | 거부 | 앱 자격으로 거부; 별도 신뢰 경계의 operator 절차만 |
| scoped operator | 업무 화면 우회 접근권 없음 | B에서는 없음 | 승인된 Bootstrap/Recovery manifest만 | 승인된 사건·대상만, deny와 복원 권한 분리 검토 |
| 일반 server service credential | 기존 cleanup/전송의 최소 기능만 | 새 governance 접근 거부 | 새 root procedure 접근 거부 | 자동 신뢰 금지 |

신규 권한관리 DTO는 B에서는 불필요하다. 운영 도구 receipt는 성공/충돌/차단 상태·operation ID·비밀 없는 검증 수치만 반환한다. A에서 추가할 때도 최소 대상 confirmation과 capability/version만 제공하며 이메일 전체 목록·인증 원본·전체 회원 제재 이력을 섞지 않는다. 사유/identity proof/credential은 public URL·브라우저 로그·GitHub 댓글에 남기지 않는다.

## 6. 필수 보안 수용 기준과 위협 모델

아래 S-01–S-14는 **선택된 경로 B에서도 생략할 수 없는 미래 구현의 수용 기준**이며 #32에 연결했다. 구체적인 정책/구현 수단의 승인 또는 이번 계획의 검증 PASS와 혼동하지 않는다.

| ID | 위협 / 반드시 관측할 결과 |
| --- | --- |
| S-01 | 신원 혼동/대상 사칭: 정확히 두 서로 다른 개인·Auth ID·account ID, 각자 MFA 실제 확인. forged/swapped UUID, 타 환경/만료 승인, 같은 계정 두 번·세 번째 계정·임의 capability 거부 |
| S-02 | 부분 초기화: 10개 grant·행별 audit·batch/consumed가 모두 commit되거나 모두 rollback. trigger/audit/연결 단절 실패 주입 및 동시 Bootstrap에서 부분 권한 0 |
| S-03 | Replay: 동일 요청 receipt 조회만, payload 교체·새 ID 재Bootstrap·권한 삭제 후 재시도 거부. 재시작·백업복원 후 과거 nonce 재활성화 거부 |
| S-04 | Self-grant/우회: UI 숨김과 무관하게 일반 app/direct RPC/옛 overload/범용 service 경로의 root grant/revoke 및 자기 상승 거부. peer root와 그 네 ordinary 권한을 간접 제거하는 우회도 거부 |
| S-05 | confused deputy/교차 권한: 호출자 제공 actor/operator/MFA flag 무시. `capability_manager`만으로 proof/moderation/sanction 접근 불가. 각 기능은 명시적 grant를 요구 |
| S-06 | 관리자 탈취: 한 명/두 명/마지막 관리자 hold 후 기존/새 세션, RPC, 읽기·쓰기·queue·proof/image·root 작업 전부 거부. 기존 Stage A restricted 상태에서도 동일하게 거부, stored grants 보존 |
| S-07 | 민감 bytes 우회: 기존 Signed URL·fresh-origin·direct Storage·이미지 준비 중 revoke/hold·cache/conditional/range 경로의 정확한 경계 입증. 미증명 항목은 BLOCKED/NOT_RUN; 기존 #25 Policy B 보존 |
| S-08 | ABA/경합: revoke→regrant, restrict→release, hold→release, recovery 전 saved form 거부; fresh form 성공. 두 관리자·두 operator·grant/탈퇴/차단 양순서, 실제 lock wait·deadlock·timeout·version 충돌 검증 |
| S-09 | 마지막 관리자/탈퇴: 일반 실수로 root가 0이 되는 경로 보호, 두 동시 탈퇴/cleanup 포함. 탈취시 0으로 격리 가능하며 안전한 승인 Recovery 존재. 일반 사용자 탈퇴/self-remedy 계약 보존 |
| S-10 | Recovery: 한 명 및 두 명 모두 앱 접근 상실, MFA 기기 상실, 운영 도구 중단·credential rotation·재시도·백업복원 실험. 무승인/옛 operator·request·token은 거부, withdrawn/restricted 부활 없음 |
| S-11 | 감사/개인정보: actor/target/capability/action/time/reason/전후 version/operation/승인 provenance 추적, 정상 기능의 update/delete/truncate 및 권한 없는 조회 거부. 실패 transaction은 성공 audit를 만들지 않고 별도 최소 실패 receipt. 비밀·raw proof 저장 금지, P8 미결을 영구보존 승인으로 쓰지 않음 |
| S-12 | SQL 경계: RLS·GRANT·SECURITY DEFINER/search_path·함수 volatility·모든 호출 가능한 overload·최소 operator 역할 검증. SQL injection/임의 capability/대상 열거/일반 role 직접 DML 거부 |
| S-13 | 회귀/보존: 001–044 bytes/hash·기존 데이터·권한 세대·Stage A 감사/제재/appeal·Auth/Verification/Notices/Q&A/Revision/D09–D11/Vault/Policy B 보존. 신규 forward/failure/rollback/retry/restore 검증 |
| S-14 | 증거/운영 gate: exact code/최종 HEAD CI, 별도 fresh-context 리뷰, 실제 격리 provider/HTTP/브라우저 증거. self-test≠독립 리뷰, merge≠release, contest≠Production. P8와 배포환경 검증은 실운영 전 별도 완료 |

## 7. 구현 전 필요한 인간 결정

아래 P1–P8는 **이 계획에서 사용하는 정책 식별자**다. 경로 B 선택 및 **P7 중 B-1 유예만 승인**되었다. P1–P6, P7의 후속 세부 정책, P8은 미승인이다. #32 생성과 Docs-only Draft PR은 추적 준비 승인으로, 정책 승인이나 구현 착수를 뜻하지 않는다.

| 정책 | 승인할 구체적 선택 / 추천 | 언제까지 필요한가 |
| --- | --- | --- |
| P1 운영자·두 개인 신원 | 허용 operator class·자격 보관·두 대상 확인 수단·MFA factor/재인증 신선도. 공동 창립자 확인과 외부 독립 승인 구별 | Bootstrap 코드/신뢰 루트 구현 전 |
| P2 Bootstrap/활성화 | 통제된 도구/좁은 SQL, manifest binding/유효시간, 1회 실행·외부 receipt·원자성/실패 방식, 보안 경계 선배치 후 grant. 둘 중 한 계정만 선활성화하지 않음 | provisioning 구현 전 |
| P3 MFA 지속 집행 | 관리자 보호 요청의 AAL2, enrollment/challenge/reset/unenroll과 factor 변경 시 무효화, provider 검증과 DB 연결 방식 | 관리자 gate/MFA 변경 전 |
| P4 사고 차단 | 별도 deny-only hold 추천 vs 기존 community restriction 사용. 누가 누구를 차단/해제하고 증빙·이미지 전송 종료를 언제 완료로 볼지; 마지막 관리자 차단 허용 및 복원 승인 분리 | privileged-target·민감 전송 변경 전 |
| P5 마지막 관리자·탈퇴 | 동시 탈퇴·계정 삭제/cleanup·한 창립자 이탈의 처리. 일반 사용자 탈퇴 보존, 고정 두 명 변경/대체·운영 중단 조건 | 탈퇴/root 보호 구현 전 |
| P6 Recovery | 두 앱 계정 모두 잃은 상황의 별도 operator 접근, 실제 복구 담당/보관·대체 확인·quorum, compromised operator와 DB 복원 처리 | Recovery 구현 및 어떤 실제 grant 전 |
| P7 위임/회수 | **B-1 유예는 사용자 선택 완료.** 향후 네 ordinary 권한의 대상/peer/자기 회수 규칙은 미승인. 최고 권한과 창립자 보호를 일반 UI로 우회하지 않음 | 후속 B-1 구현 전 별도 승인; 이번 B 범위에서 제외 |
| P8 감사 보존·폐기 | 식별자 최소화/접근자·보관 기간·탈퇴 후 연결·정정/폐기·백업/외부 receipt 보존/분쟁 보존, 실제 책임자. 기간 임의 확정 금지 | audit 데이터 모델의 관련 결정은 구현 전; 완전한 운영 보존/폐기 정책은 실제 운영 전 |

P8 미결 동안 합성 데이터로 구조를 검증할 수 있지만 real-person audit를 쌓는 실운영을 준비 완료로 선언할 수 없다. P6 미결을 “운영자가 DB에서 수동 수정하면 된다”로 처리하지 않는다. 승인되지 않은 선택은 문서/댓글에서 모두 PROPOSED/DECISION_REQUIRED로 유지한다.

P7은 최고 권한의 일반 UI 부여/회수 금지를 완화하는 선택지가 아니다. P8은 새 governance/보안 감사의 미결 운영 정책을 다루며, 기존 D-05의 증빙 삭제 기한과 탈퇴 후 인증 감사의 최대 90일 정책을 변경하거나 연장하지 않는다.

## 8. 구현 순서·격리 검증·독립 리뷰 계획

1. **정책/계약 확정:** 경로 B와 #32 생성은 선택/승인되었다. 관련 P1–P8의 남은 결정·정확한 allow/forbid/AC·필요한 ADR를 확정하고 독립 설계 리뷰와 명시적 사용자 코드 구현 승인을 받은 뒤에만 #32의 별도 branch/Task를 만든다. 현재 문서/Issue 생성은 그 실행 승인을 대신하지 않는다.
2. **안전 경계 선구현:** Migration 045+와 private 원장/audit/hold, 모든 관리자 gate, MFA 및 last-manager 경계를 먼저 구현한다. 실제 grant 없는 합성 fixture로 direct RPC/ACL/영역 분리부터 확인한다. 기존 일반 사용자 권리를 회귀 검증한다.
3. **좁은 운영 도구:** prepare/status/apply-bootstrap/block/recover 작업을 승인한 범위만 제공한다. deny와 privilege restoration의 권한·확인을 분리하고, 실행자 등록/승인자 관리 UI는 만들지 않는다. 어떤 app session도 operator credential을 취득하지 못하게 한다.
4. **정확한 2×5 시나리오:** 기존 네 화면에 synthetic 창립자 두 명으로 각각 접근한다. 신원/MFA/10개 explicit grants, audit, 동시 첫 실행, 중간 실패, 응답 유실, payload 교체/replay를 실제 provider/DB에서 관측한다.
5. **차단/복구/탈퇴:** S-06–S-10 모든 조합, old/fresh session과 form, root 0, 서로 동시 탈퇴, provider 장애, proof Signed URL/이미지 경합, 독립된 복구 접근을 검증한다. 부족하면 보안 원칙을 낮추지 말고 구체적인 보완 제안에서 STOP한다.
6. **회귀·CI·독립 리뷰:** 전체 승인 범위가 끝난 exact code SHA와 최종 문서 HEAD에 각각 필요한 CI를 확인한다. fresh-context Reviewer에게 repo/Issue/계약/base/head/증거만 전달한다. full main...head diff, S-01–S-14, forbidden areas, 트랜잭션/ACL/실제 공격을 독립 재검증한다. 새로운 FAIL은 기록하고 수정 후 새 SHA re-review를 받는다. PR/merge/release는 별도 승인이다.

안전한 자동 검증은 `.node-version`의 Node 24.11.1, packageManager npm 11.6.2를 사용한다. `DB_DRIVER=pglite`, `PGLITE_DATA=memory://`, `DATABASE_URL` unset, `NEXT_TELEMETRY_DISABLED=1`을 설정한 후 `npm ci --no-audit --no-fund`, `npm run check:harness -- --fixtures`, `npm run typecheck`, `npm test`, `npm run build`, full/production `npm audit`를 수행한다. build가 운영 배포를 뜻하지 않는다. 새 tests는 현재 [재귀 discovery](../../scripts/test.mjs)에 실제 포함되는지 확인한다.

현재 CI는 main push/PR 및 workflow_dispatch에서만 실행된다. 계획 브랜치 push만으로 CI가 돌았다고 기록하지 않는다. 미래 구현에서는 기존 품질 workflow의 exact ref를 실행/확인하고 code HEAD와 마지막 문서 HEAD를 구분한다. CI는 memory 검증이며 실제 Supabase/Storage 보안 증거를 대체하지 않는다. production secret·실제 scraping·db:init은 금지다.

실제 통합 검증은 기존 [Stage A ExecPlan](28-account-sanctions.md)의 방식으로 **새 disposable loopback Supabase/PostgreSQL stack**, 합성 두 창립자/일반 사용자/공격자, 별도 임시 브라우저(390/320px)를 만든다. 기존 dev DB/백업/개인 계정/notice_all은 재사용하지 않는다. 새 issue prefix가 기존 `local-stack.ts` guard에 허용되어 있지 않으면 승인된 구현 변경으로 guard를 좁게 확장하며 이를 우회하지 않는다. 001–044 복사본과 필요한 baseline 후 새 Migration을 적용한다.

기존 `tests/auth/integration/admin-freshness{,-http,-races,-browser,-images,-migrations}.ts`, `sanctions{,-http-browser,-migrations}.ts`, `sanctions-regression.ts`의 provider/HTTP/browser/migrations/security 그룹을 필요한 환경/조건에 맞춰 순차 실행한다. 거기에 새 실제 Bootstrap/Recovery/MFA/hold/last-manager/backup-replay suite를 더한다. PGlite·mock만으로 Auth MFA/Storage/잠금 안전성을 PASS 처리하지 않는다. 실제 wait 상태와 전후 DB/감사/bytes를 비교하며, 신원·토큰·증빙 원문 대신 최소 receipt를 보관한다.

Migration 검증은 합성 데이터가 채워진 044 → 새 schema의 forward, 실패 rollback, ledger-aware retry/repeat, pre/post dump restore 및 provider/external receipt 대조를 포함한다. 과거 리뷰처럼 raw SQL 재실행과 ledger skip의 결과를 구분한다. rollback은 기존 grant/audit 삭제나 과거 SQL 덮어쓰기가 아니라 안전한 hold 상태 유지와 승인된 forward repair/격리 복구로 설계한다.

## 9. Issue 분리와 종료 조건

- **#29는 설계/보안 gate의 부모로 유지**한다. 새 체크포인트는 경로 선택과 미승인 정책을 구분하며 본문을 승인 완료로 고치지 않는다.
- **대회용 B-2 하위 Issue #32:** 두 창립자 provisioning + 필수 보안 경계/긴급 차단/Recovery를 다루는 `IMPLEMENTATION_BLOCKED_PENDING_POLICY_APPROVAL` 계약 초안이다. 필요한 MFA·민감 증빙·탈퇴 보완은 명시 승인 뒤 이 작업의 필수 dependency로 묶는다. 10개 grant만 완료하고 나머지를 실운영 후속으로 미루지 않는다.
- **정식 운영 B-1 후속 초안:** 네 ordinary capability의 범용 위임·회수 UI/RPC/대상 확인/감사 열람. 학생회/학과사무실 지정·승계는 이 후속에서도 자동 승인되지 않는다.
- **정식 운영 readiness 후속 초안:** P8 보존·폐기, 실제 운영자/백업·양측 상실 복구 rehearsal, 배포환경/CDN·릴리스 승인. 합성 대회 시연 완료와 실제 이용자 운영 가능성을 분리한다. 대회 전에 실사용자를 받는다면 이 gate도 그 전에 완료해야 한다.

계약/초안은 [별도 문서](29-contest-admin-issue-drafts.md)에 있다. A만 #32로 생성했고 B/C는 문서 초안으로 유지한다. 구현 담당자·exact path allowlist·미결 정책은 확정하지 않았다. 이 작업은 네 문서의 Harness/Diff와 원격 checkpoint, main 대상 Docs-only Draft PR 및 #29 선택 댓글 확인 뒤 **CONTEST_ADMIN_PATH_B_TRACKED_DRAFT_PR** 또는 **CONTEST_ADMIN_SCOPE_UPDATE_BLOCKED**로 보고하고 STOP한다. PR은 Draft로 유지하며 구현·Migration·ready/merge·Production으로 진행하지 않는다.

## 10. 단계별 인간 결정 — 추천안과 대안도 미승인

아래는 결정을 돕는 구체적 선택지다. **추천 기본안은 승인값이 아니며 코드 상수/역할/보존 기간으로 채워 넣지 않는다.** 일부 결정은 DB 원장·상태 전이·권한 경계를 좌우하므로 합성 계정 구현에서도 먼저 정해야 한다. 실제 이름/계정/비밀은 공개 GitHub에 쓰지 않고 제한된 운영 기록에 둔다.

### 10.1 지금: 합성 계정 기반 구현 전에

| 결정 | 추천 기본안 (DECISION_REQUIRED) | 대안과 영향 |
| --- | --- | --- |
| P1 실행자/신원 신뢰 모델 | 앱 세션과 별개의 최소권한 operator가 실행. 두 창립자 각각의 계정 소유 확인과 직접 MFA challenge 결과를 환경/대상/작업에 binding. 합성 환경에서는 역할·검증 어댑터만 모사하고 실제 사람 확인 완료로 기록하지 않음 | 지정된 외부 운영자가 실행할 수 있으나 실제 가용성/자격 관리 승인이 필요. 창립자 중 실행자를 정해도 수혜자 공동 확인이라는 사실을 그대로 기록 |
| P2 도구·공동 확인·신선도 | 고정 manifest CLI + 좁은 procedure, 두 대상의 별도 확인 receipt, 승인 유효시간 **5분 후보**, 실행 직전 현재성 재검사. DB 외부 consumed receipt와 복원 세대 대조 | 같은 불변식을 집행하는 검토된 transaction SQL/runbook. 유효시간 대신 매 apply마다 재challenge할 수 있으나 provider 장애/만료 처리도 설계해야 함. 임의 INSERT는 대안이 아님 |
| P3 MFA/수단 상실 | 지원 여부를 격리 검증한 TOTP 후보, 보호 요청 AAL2와 live 보안 상태 확인. factor reset/unenroll/분실 시 hold, 재확인 후 별도 Recovery; 오래된 AAL2만으로 복귀 금지 | 지원이 입증된 다른 MFA 수단을 선택하되 같은 집행 기준 유지. factor 변경 즉시 관측 방식과 유효시간은 provider 제약 확인 후 승인하며, 등록 여부 검사만으로 축소하지 않음 |
| P4 차단/해제 권한 | 지정된 operator가 별도 도구에서 한 명/두 명/마지막 관리자 모두 deny-only hold 가능. 해제는 새 사건 승인·신원/MFA 재검증을 거친 Recovery로 분리 | 두 실행자의 공동 확인을 차단에도 요구할 수 있으나 긴급 가용성이 줄어듦. 승인된 별도 비상 차단 경로가 여전히 필요. 일반 UI의 peer root/ordinary 권한 변경은 어느 안에서도 금지 |
| P4 증빙 전송 경계 | 차단 완료 이후 새로운 원본 접근을 허용하지 않는 기준으로 실제 발급 URL/Storage 시험. 기존 redirect로 충족 못 하면 승인된 인증 proxy 및 기존 URL 접근 폐쇄 설계 검토 | 같은 기준을 입증하는 Storage의 접근 무효화 수단. TTL만 기다리는 방식이나 기존 Q&A 예외 자동 적용은 수용 기준을 충족하는 대안이 아님. 먼저 관측하고 정확한 변경 범위를 승인 |
| P5 마지막 관리자/본인 탈퇴 | 일반 권한 조작의 마지막 관리자 제거는 거부. 창립자에게 안전한 인계 절차를 안내하되 본인 탈퇴를 무기한 막지 않음. 탈퇴를 확정하면 원자적으로 비활성화하고 필요 시 관리자 기능 0의 격리 상태 + 별도 Recovery | 창립자 이탈 시 한 명만 남아 임시 운영할지, 둘 중 누구든 이탈하면 관리자 업무 전체를 중단할지 결정. 두 명 목표/대체 roster/cleanup과 동시성 규칙을 함께 승인. 자동 대체 임명은 금지 |
| P6 양측 상실/운영 자격 복구 | 두 앱 계정과 독립된 운영 접근 및 분리 보관한 복구 자격, 두 사람의 재신원 확인, 기존 operator 폐기/회전과 외부 receipt 대조. 합성 테스트는 앱/MFA·기존 operator 모두 상실해도 새 승인으로 복구함을 입증 | 실재하는 외부 custodian 또는 복구 quorum을 지정하는 안. 존재하지 않는 독립 승인자를 문서로 만들어 가용성을 가정하지 않음. 실제 보관자/대체 검증/최소 정족수는 인간 결정 |
| P8 구현용 데이터 모델 | 원문 신원증명/비밀을 저장하지 않고 최소 actor/target·operation/version·승인 참조만. 접근 역할·탈퇴 연결의 분리/가명화·폐기 가능성·외부 receipt/backup 구조를 먼저 결정. 합성 데이터만 검증 | 원장 식별자와 신원 연결표를 더 강하게 분리할 수 있으나 감사 추적/폐기 절차가 늘어남. 보존기간 미정은 실제 데이터 수집이나 영구 보관 허가가 아님 |

이 선택을 결정 기록/필요한 ADR 및 #32 exact scope에 반영한 후 **독립 설계 Reviewer의 검토와 사용자의 코드 구현 승인**이 필요하다. 리뷰어는 두 창립자의 Bootstrap 공동 확인과 다른 역할이다. 지금은 새 Migration/코드/테스트/합성 계정을 만들지 않는다.

### 10.2 대회 비공개 시연 전에

- **환경/데이터:** 추천은 승인된 일회용 격리 Supabase/PostgreSQL/Storage와 합성 두 창립자/합성 증빙만 사용한다. 대안인 실제 창립자 계정 사용은 신원·각 MFA 확인, 실제 대상 manifest와 실행자/공동 확인·자격 관리·grant를 별도 승인받아야 한다. 비공개라는 이유로 실계정 승인을 생략하지 않는다.
- **시연 운영:** 사용할 MFA 수단과 reset/분실 대응, 차단 담당자·해제 승인, 한 명/양측 접근 상실 및 operator 자격 복구 runbook을 정한다. 선택한 유효시간/재인증 조건을 실제 provider에서 검증하고 두 계정 각 다섯 grant·전체 차단·이미 발급 URL·last-manager/탈퇴·replay/restore를 rehearsal한다.
- **통과 조건:** S-01–S-14의 실제 격리 증거, Stage A 회귀, exact-HEAD CI와 독립 구현 리뷰를 모두 확인한다. 필수 항목을 입증하지 못하면 기능을 준비 완료로 시연하지 않는다. 실제 사람의 감사 기록이 생기는 시연이면 그 전에 해당 P8 보존·폐기/책임을 승인한다.

### 10.3 실제 학생을 받는 공개 서비스 전에

- **실제 사람과 복구 책임:** 두 창립자의 실제 신원/MFA·개인 계정, 지정 운영자/복구 자격의 실가용성, 보관자와 분실 시 대체 확인/quorum을 확정한다. 배포환경에서 양측 앱 계정 상실과 운영 자격 교체/백업복원/old request 거부를 입증한다. 창립자 공동 확인을 외부 독립 2인 승인으로 쓰지 않는다.
- **P8 전체 운영 정책:** 새 감사/승인/외부 receipt의 각각의 보존기간, 탈퇴 후 식별 연결, 열람자, 폐기 실행/검증 책임자, backup·분쟁 보존 예외를 명시한다. 추천은 필요한 최소 필드와 목적별 기간을 분리해 책임자를 지정하는 안이며, 대안은 한 기간으로 관리하는 단순안이다. 어느 안도 임의 영구 보존/미정 기간으로 운영할 수 없고 기존 D-05 기한을 바꾸지 않는다. 실제 기간 수치는 사용자 결정이 필요하다.
- **환경과 실행 승인:** 실제 topology의 Auth/Storage/CDN/증빙 접근, 배포·Migration·rollback/forward repair·사고 대응을 별도 검증한다. exact release SHA, 대상 환경과 실제 2×5 manifest에 대한 **Production/실계정 grant 실행 승인**을 별도로 받는다. 이번 Docs-only Draft PR 승인으로 대체하지 않는다.
- 범용 위임/회수와 학생회·학과사무실 지정·승계는 여전히 후속 초안 B/별도 운영 결정이다. 초안 C를 만들거나 완료 처리하는 것만으로 #32의 필수 보안/복구 검증을 면제하지 않는다. 대회 전에 실제 학생을 받으면 이 공개 운영 조건도 그 전에 충족해야 한다.
