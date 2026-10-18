# Issue #32 — 공동 관리자 보안 구현 ExecPlan

현재 기술 설계 해결 작업은 [새 실행 계획](#기술-설계-해결--현재-실행-계획)을 따른다. 그 절의 정확한 E1–E9는 아래 PR34 당시 후보 표를 이번 설계에서 구체화한 것이며, 어떤 코드도 구현 승인하지 않는다. 이전12단계·정책·위험·검증 이력은 보존한다.

[Task / S-01–S-14](../../harness/tasks/32-security-policy-contract.md) · [승인 정책 ADR 0003](../decisions/0003-contest-admin-security-policy.md) · [Evidence](../../harness/evidence/32-security-policy-contract.md)

**POLICY_BASELINE_APPROVED_IMPLEMENTATION_BLOCKED_PENDING_DESIGN_REVIEW**. 아래는 독립 리뷰에 제출하는 **미구현 설계**다. 정책 기본안은 승인되었지만 설계 선택의 타당성, 정확한 코드 범위와 코드 실행은 아직 승인되지 않았다. 이번 작업은 문서/추적/Draft PR에서 끝난다. 코드 또는 SQL 예제를 실행 지시로 제공하지 않는다.

## 기준과 기존 인터페이스

기준 main은 `66d7684e0efa88d60423f2a5f1a2181e0f968690`, Stage A #28 CLOSED, PR #33 merged다. 001–044가 존재한다. [Stage A Task](../../harness/tasks/28-account-sanctions.md), [Evidence](../../harness/evidence/28-account-sanctions.md), [ExecPlan](28-account-sanctions.md)의 기존 FAIL→수정→독립 PASS는 그 SHA에 귀속한다. 이번 정적 조사 또는 CI로 재실행되었다고 하지 않는다.

| 경계 | 확인한 실제 파일·인터페이스 | 데이터/변경 필요성 |
| --- | --- | --- |
| 신원·탈퇴 | `src/auth/account.ts` verifiedUser/requireAccount, `src/auth/withdrawal.ts` withdraw/retryCleanup, `src/platform/auth/lifecycle-admin.ts`, 001/004/006 | accounts/auth_user_id, cleanup_jobs, nickname/archive identity. withdraw_my_account/finish_account_cleanup 및 provider deletion 전후 보안 세대/roster 직렬화 필요. |
| 공통 관리자 | `src/auth/admin-freshness.ts`, 041 unrestricted_capability_id, 044 admin_form_context/require_fresh_admin | account_capabilities.grant_version, operational_restrictions.sanction_version, resource preconditions 보존. Hold/epoch/MFA는 현재 없다. |
| 인증 심사·원본 | `src/auth/verification.ts`, `src/app/account/verification/proof/[id]/route.ts`, `src/platform/auth/verification-storage.ts`, `verification-config.ts`; 010/011/012/043/044 | has_verification_reviewer, reviewer_verifications, authorize_verification_proof, decide_verification, revoke_verification. verification_applications/proofs/events; signer는 60초 URL redirect. |
| 공지 관리 | `src/notices/management.ts`, `requests.ts`, `read.ts`; 022/023/024/044 | my_notice_access/is_manager, get_my_notice_source/list_notice_source_requests/get_notice_default_sources, review_notice_source_request/manage_notice_source/set_notice_default_sources; source_requests/source_audit/default_sources. |
| Q&A moderation | `src/qna/moderation.ts`; 035–040/044 | moderator_id/require_moderator, get_qna_moderation_queue/case, moderate_qna_report/finalize_qna_hide/review_qna_reconsideration; report_cases/content_visibility/moderation_actions/reconsideration_state. |
| 민감 이미지 service 경로 | `src/platform/qna/evidence-vault.ts`, `src/app/qna/evidence/[id]/route.ts`; 039/041 | openQnaEvidenceDelivery는 getUser의 ID만 begin_qna_evidence_delivery에 전달. revalidate_qna_evidence_delivery/finish_qna_evidence_delivery, evidence_serving_permits/object_map. MFA 증거와 현재 세대 연결 필요. |
| 계정 제재 | `src/admin/sanctions.ts`, `src/auth/sanctions.ts`; 041/042 | my_account_sanction_access/get_account_sanction_queue/case/action, manage_account_sanction/review_account_sanction_appeal, require_sanction_manager/lock_account_sanction. privileged target 거부 유지. |
| HTTP·세션 | `src/app/auth/context.ts`, `src/platform/auth/server.ts`, `src/proxy.ts` | 요청별 client/cookie/no-store. proxy는 세션 refresh이며 전체 관리자 인가가 아니다. |

현재 044의 변경 RPC는 인증 2개, 공지 3개, Q&A 3개 총 8개다. 042의 제재/이의 심사는 별도로 검사한다. 읽기·목록·상세·증빙과 service-only 호출도 포함한다. 위 목록은 현재 소스의 설계 시작점이다. 구현 M1에서 SQL catalog의 실제 모든 callable overload/ACL 및 route 분기와 대조하여 누락이 있으면 범위를 다시 리뷰한다.

## 범위 후보와 승인 게이트

아래 **어떤 코드도 지금 수정하지 않는다**. `CANDIDATE`는 경로가 확인된 후보이고 `SCOPE_REVIEW_REQUIRED`는 선택/추가 승인이 필요한 영역이다. 승인 이후에도 디렉터리 전체를 허용하는 표가 아니다. 신규 파일은 이름 제안이며 존재/구현된 것으로 링크하지 않는다. 코드 경로 변경 승인 시 Task allowlist를 정확한 파일 단위로 갱신한다.

| ID | 예상 파일 | 검토 대상과 조건 |
| --- | --- | --- |
| E1 | `supabase/migrations/<verified-next-version>_admin_security_*.sql`; `tests/auth/migration-hashes.json` | SCOPE_REVIEW_REQUIRED: 다음 번호/분할 파일을 시작 시 확정. 현재 045 후보. 기존 44개 SQL/hash 불변, 승인된 신규 hash만 추가. |
| E2 | 신규 후보 `src/auth/admin-security.ts`, `src/platform/auth/admin-mfa.ts`; 기존 `src/auth/admin-freshness.ts`, `src/auth/public.ts`, `src/platform/auth/server.ts`, `src/app/auth/context.ts`, `src/proxy.ts` | CANDIDATE: session/epoch/MFA 공통 계약과 최소 matcher. SCOPE_REVIEW_REQUIRED: provider event hook/adapter·schema 의존 및 전용 인증 verifier 역할. 일반 회원 auth 의미 변경 금지. |
| E3 | `src/auth/verification.ts`; `src/app/account/verification/actions/route.ts`, `reviewer/page.tsx`, `reviewer/[id]/page.tsx`, `reviewer/layout.tsx` (뒤 세 경로도 `src/app/account/verification/` 기준) | CANDIDATE: 심사 reads/forms/mutations의 개별 권한·MFA. 원본 전송은 E7에서 별도 승인. |
| E4 | `src/notices/management.ts`, `requests.ts`, `read.ts`, `public.ts`; `src/app/notices/manage/page.tsx`, `manage/catalog/route.ts`, `sources/[id]/page.tsx`, `actions/route.ts` (각 묶음의 첫 전체 디렉터리 기준) | CANDIDATE: 관리자 분기만. 일반 피드/구독/수집 authority, ID/first_seen_at/link/cooldown 불변. |
| E5 | `src/qna/moderation.ts`; `src/app/qna/moderation/page.tsx`, `[id]/page.tsx`, `forms.tsx`, `actions/route.ts`; `src/admin/sanctions.ts`, `src/auth/sanctions.ts`, `src/auth/sanction-request.ts`; `src/app/admin/account-sanctions/page.tsx`, `[id]/page.tsx`, `actions/route.ts` | CANDIDATE: 각 묶음 디렉터리 내 관리자 DTO/forms/RPC. 본인 appeal/reconsideration와 일반 사용자의 권리·Stage A privileged-target 거부는 보존. |
| E6 | `src/auth/withdrawal.ts`, `src/platform/auth/lifecycle-admin.ts`, `src/app/account/withdraw/page.tsx`; 신규 후보 `src/app/account/security/page.tsx`, `src/app/account/security/actions/route.ts` | CANDIDATE: 탈퇴와 최소 관리자 MFA/복구 필요 안내. SCOPE_REVIEW_REQUIRED: MFA reset/factor 관리 provider 통합, 추가 UI/CSS 필요 시 정확한 파일 제시. 일반 위임 UI 없음. |
| E7 | `src/app/account/verification/proof/[id]/route.ts`, `src/platform/auth/verification-storage.ts`, `verification-config.ts`, `verification-maintenance.ts`, `src/auth/verification-maintenance.ts`; `src/platform/qna/evidence-vault.ts`, `evidence-vault-contract.ts`, `src/app/qna/evidence/[id]/route.ts`; 신규 후보 `src/platform/auth/verification-delivery.ts` | **SCOPE_REVIEW_REQUIRED**: 인증 원본 proxy, 기존 객체/URL 폐쇄 journal·전환, permit, CDN/Range 정책, maintenance 통합. D-05와 Q&A Policy B를 보존하는 상세 변경·추가 ADR 승인 후에만 구현. |
| E8 | 신규 후보 `scripts/admin-security.ts`, `src/admin/security-manifest.ts`, `src/platform/admin/security-operator.ts`, `docs/development/ADMIN_SECURITY.md` | **SCOPE_REVIEW_REQUIRED**: 별도 실행 credential·verifier·외부 원장/복구 authority 어댑터의 경로/배포 형태 확정. 실행 CLI와 app bundle 분리; 외부 서비스 선택·인프라 파일/의존성 임의 추가 금지. |
| E9 | 신규 후보 `tests/auth/admin-security.test.ts`; `tests/auth/integration/admin-security.ts`, `admin-security-races.ts`, `admin-security-recovery.ts`, `admin-security-storage.ts`, `admin-security-http-browser.ts`, `admin-security-migrations.ts`; 기존 `tests/auth/integration/local-stack.ts`, `target.ts`, `sanctions-regression.ts` | CANDIDATE: 합성 검증. SCOPE_REVIEW_REQUIRED: generated stack 허용 tag/port와 test discovery 최소 변경 확정. 기존 기대값 완화·기존 fixture 데이터/볼륨 삭제 금지. |

의존성 방향은 Next composition → 기능 public 계약 → platform adapter다. platform이 Next route를 import하거나 다른 기능 내부 테이블을 TypeScript로 직접 조작하지 않는다. DB의 보안 helper 연결은 소유 모듈의 명시된 함수 계약으로만 한다. 근거 원본을 Q&A Vault로 합치거나 새 전송 서버를 도입하는 것은 위 후보 범위를 자동 확장하지 않으며 별도 아키텍처 승인 대상이다.

## 위협 및 실행 주체

| 주체/상태 | 기존 네 업무 | Bootstrap / Recovery | 긴급 Hold |
| --- | --- | --- | --- |
| 일반/인증 회원, anon | 기존 본인 권리만 | 거부 | 거부 |
| 한 capability만 가진 합성 대조군 | 해당 기능 + 현재 MFA/계정/제재/epoch 조건 | 앱 권한으로 거부 | 앱 권한으로 거부 |
| 정상 두 창립자 | 각각 다섯 명시 연결 중 해당 업무 권한으로만 | 별도 운영 인증/공동 확인 절차 | 각자의 별도 강한 deny 운영 자격 |
| capability_manager 단독 | 나머지 네 기능·원본 거부 | 앱으로 grant/revoke 불가 | 앱 자격만으로 불가 |
| held/restricted/withdrawn/구 세대 | 관리자 경로 전부 거부; 승인된 일반 본인 권리 별도 | suspect 앱 세션 승인 불가; P6 독립 자격 절차만 | 현재 별도 deny 자격이 적격인지 독립 검사 |
| 앱 service credential | 기존 좁은 cleanup/전송만, 사용자 권한 전달 증거 필요 | root procedure/DML/역할 전환 거부 | 거부 |
| 제한된 Bootstrap/Recovery operator | 업무/증빙 우회 접근 없음 | 고정 manifest와 유효한 공동 증거에 한정 | 별도 deny 권한이 있을 때만 |
| deny operator | 업무/증빙 우회 접근 없음 | grant/recover/reset/purge 거부 | 지정된 founder roster에 deny만 |

검토할 공격자는 탈취 앱 세션/old AAL2 JWT, 클라이언트 UUID·epoch·MFA flag 위조, cross-capability confused deputy, 이전 operator 재사용, 두 동시 실행자, rollback된 DB와 접근 가능한 old URL을 포함한다. DB owner/인프라 최고권한 전면 탈취는 DB trigger만으로 막을 수 없다. 앱과 분리된 최소 운영 credential·외부 기록·복구 신뢰가 남아 있다는 조건을 명시한다.

## 보안 상태·원장·감사 설계 후보

아래 private 엔터티는 **논리 이름 제안**이며 SQL을 작성한 것이 아니다. 노출 schema에 두지 않고 ordinary/public/anon/authenticated/service_role의 직접 DML 및 새 root 함수 EXECUTE를 제거한다. operator에는 필요한 procedure 실행만, NOINHERIT/SET ROLE 경계·default privileges·함수 소유자 분리를 검증한다. SECURITY DEFINER는 고정 빈 search_path, 완전 수식 이름, bounded input, 최소 DTO를 사용한다. 잠금을 잡는 RPC는 PostgREST read-only와 충돌하지 않는 volatility를 검증한다.

| 논리 엔터티 | 최소 상태·키·불변식 |
| --- | --- |
| installation_security | env/install ID, DB restore generation, 외부 generation 참조, bootstrap 완료 여부, 상태(SEALED/ACTIVE/QUARANTINED/RECOVERY_NEEDED), version. 최초 등록/복원 상태가 불명확하면 SEALED. 레코드 부재는 초기화 허가가 아니다. |
| founder_roster / admin_security_state | account_id, roster 상태(active/departed), hold 상태(clear/denied/closing/complete), security_epoch. stored capability와 별개. departing founder는 승인 집합에서 즉시 제외. |
| admin_session_bindings | 검증된 provider session 식별자·account·epoch·factor 세대·인증 이벤트 연결, revoke 상태. 클라이언트가 현재 epoch를 제출하여 binding을 만들 수 없음. 복구 시 옛 session ID를 새 epoch에 재결합하지 않음. |
| security_operations / confirmations | install+operation ID unique, 고정 core digest, 종류·정책/도구 버전·예상 상태·확인별 issuer/subject/유효시간/소비, DB 결과 receipt. 같은 ID 다른 digest 거부; 최초 Bootstrap 성공은 설치당 최대 1건. |
| security_events | 불변 사건 ID, 최소 actor/target의 분리된 참조, action/capability, previous/new version, operation, 시각, 사유 코드. 10개 outcome에 CREATED/ALREADY_PRESENT를 구별. rollback 성공 사건 없음. |
| security_reasons / identity_links | 상세 사유와 계정 식별 연결을 사건 본문과 분리. 접근 목적과 폐기 별도. 사건 행에 이름/이메일/인증 원본 저장 금지. |
| approval_receipts / failure_events / audit_access_events | 각각 별도 목적의 최소 승인/실행 provenance, 실패 코드/사건, 감사 조회 주체·목적·범위. audit 조회가 무한 재귀 이벤트를 만들지 않도록 한 요청당 조회 receipt만. |
| external_installation_fence | 앱 DB 백업과 독립된 CAS 상태: 설치 ID/복원 세대/Bootstrap 실행됨 또는 결과 불명. 장기 anti-replay 부분에 계정 ID·전체 manifest·개인 확인 증거를 넣지 않음. 개인 receipt 연결은 분리·폐기 가능. |

`grant_version`, `sanction_version`, resource/visibility/hide-action 버전은 기존 계약대로 유지하고 `security_epoch`를 추가 전제조건으로 사용한다. Hold/해제/Recovery/수단 재설정/탈퇴·의심 세션 사건마다 epoch를 바꾼다. 설치 restore generation은 계정 epoch와 별도로 검사한다. 정상 사용자 RPC는 관리자 여부와 무관하게 기존 자기 권리를 보존한다.

P8의 여섯 분류별 합성 접근 테스트를 만든다. app 역할은 governance audit를 직접 읽지 못하며, 운영 조회도 사건/목적에 제한된 최소 DTO와 조회 receipt를 남긴다. purge는 Bootstrap/deny/recovery 자격에 묶지 않는 별도 승인된 개인정보 maintenance 작업이다. 테스트용 합성 purge role로 unlink/사유/승인자료 폐기·권한 거부를 검증하되 실제 기간/보관자/role 발급은 운영 Gate다. 최소 설치 차단 상태의 수명은 개인정보 기간으로 정하지 않는다. 이를 제거해야 할 때는 해당 설치가 영구 SEALED임을 먼저 보장하며 새 설치인 것처럼 재초기화하지 않는다.

## Manifest와 5분 확인

고정 core: schema/policy/tool version, env/install/restore generation, operation ID/type, 정확한 두 account/Auth ID, 정확한 다섯 capability의 정렬된 집합, 각 계정 lifecycle/restriction/grant 버전·기존 연결 목록·hold/epoch/roster 사전 상태, 발급/만료 시각. 이름·이메일 자유 검색 대신 이미 확인된 opaque ID를 사용한다. 예상 외 기존 최고 권한/부분 설정/권한 출처 불명은 충돌로 STOP한다. 적법한 기존 연결은 manifest에 개별 출처/버전을 고정하고 수정하지 않는다.

core의 결정적인 canonical serialization 버전과 SHA-256을 고정한다. 중복 JSON key·미지원 field/version·임의 capability·default 생략을 거부한다. digest 자체와 나중에 붙는 확인 서명 envelope는 digest 입력에서 제외해 순환을 피하되, 두 사람은 **모든 실행 의미가 담긴 동일 core**를 본다. envelope는 해당 core digest와 확인자의 identity/credential generation·환경·작업에 서명/검증 가능하게 연결한다. 필드 변경은 새 digest·두 확인을 요구한다.

발급/만료는 신뢰된 검증자 시각, 최종 유효성은 DB의 실제 실행 시각으로 검사한다. 두 확인 모두 실행 시 유효해야 하며 각각 검증 완료부터 최대 5분 이내, manifest 만료도 넘지 못한다. lock 대기 뒤, 최종 변경 직전에도 재확인한다. 미래 시각/clock 불일치·provider 오류·유효시간을 넘는 대기는 거부한다. 단순 JWT `iat`는 MFA 시각이 아니며 refresh로 시간을 새로 만들지 않는다.

**구현 전 feasibility Gate:** 정확한 Supabase Auth/CLI/SDK/서버 버전에서 TOTP challenge 생성·검증의 서버 검증 가능 결과, session/factor/event ID·검증 시각의 신뢰성, 동일 확인의 소비, factor/reset 이벤트 관측을 확인해야 한다. 일반 Provider MFA는 AICHIVE manifest를 자동 서명하지 않는다. 별도 제한 verifier가 검증된 challenge와 core를 묶는 방법과 credential/DB 역할 분리를 독립 리뷰한다. client flag, 단순 AAL2, issuer가 자기 선언한 timestamp로 대체하지 않는다. 불가능하면 부족한 API/공격 사례·대안·필요 파일/신뢰 변화를 보고하고 `SCOPE_REVIEW_REQUIRED`/구현 차단을 유지한다. **이 문서 세션에서 실험 계정/DB를 생성하지 않는다.**

## Bootstrap와 외부 Receipt 상태 전이

1. `prepare`는 읽기 전용으로 manifest 예상 상태·기존/신규 연결 수·기존 네 업무 즉시 활성화 효과를 표시한다. 운영 자격과 두 확인을 검증하되 비밀/원본을 출력하지 않는다. 안전 경계 배치·검증 receipt와 정확한 schema/tool 버전이 없으면 apply 거부.
2. 앱과 독립된 원장에서 설치별 CAS로 `RESERVED(operation,digest,generation)`를 먼저 기록한다. 동일 세대의 이미 완료/다른 reservation/결과 불명/복원 대조 미완료는 apply 거부. reservation 만료만으로 자동 재실행하지 않는다. 접근 불가도 fail closed다.
3. 제한 procedure는 외부 원장의 인증된 일회성 실행 허가를 검증한다. CLI가 제출한 `external_ok=true`를 신뢰하지 않는다. DB installation/root 잠금 → 계정 순서 잠금 → live 계정/제재/권한/Hold/확인/epoch/세대 재검사 → 필요한 연결과 각 outcome audit/DB batch receipt/완료 표지/확인 소비를 한 transaction으로 commit한다. provider/network 호출은 DB 잠금을 잡은 채 실행하지 않는다.
4. DB commit 뒤 외부 상태를 `COMMITTED`로 기록한다. 외부 finalization 실패는 DB rollback이 아니다. `RESULT_UNKNOWN/RECONCILIATION_REQUIRED`로 표시하고 새 apply/grant를 닫는다. 외부 장애가 Hold deny 자체를 방해하지 않게 DB deny 사건과 재시도용 outbox는 별도로 유지한다.
5. 응답 유실·충돌은 `status(operation ID)`로 양측 결과를 조회한다. 같은 요청도 apply를 재수행하지 않는다. 증거가 일치할 때 기존 결과를 반환하거나 외부 receipt만 조정한다. DB 미실행이 확실히 입증된 실패도 기존 확인을 재사용하지 않으며 별도 검토 후 새 operation/두 확인으로 준비한다. 이미 한 번 성공했다면 이후 Bootstrap은 영구 거부한다.

| DB / 외부 상태 | 허용 동작 |
| --- | --- |
| 둘 다 미등록 또는 외부 상태 접근 불가 | SEALED, 운영 설치 등록/신뢰 확인 필요; 부재를 최초 실행 허가로 사용하지 않음 |
| 미실행 / RESERVED | 실패·불명 확인만. 자동 reservation 해제/두 번째 apply 금지 |
| 완료 / RESERVED 또는 불명 | 결과 대조/외부 finalization 복구만; 신규 grant 금지 |
| 완료 / COMMITTED 동일 digest·세대 | 기존 receipt 조회; 두 번째 Bootstrap 금지 |
| 미실행·오래된 상태 / 외부 COMMITTED 또는 더 새 세대 | 복원 격리 및 새 Recovery 사건; Bootstrap 거부 |
| ID/digest/세대 불일치 또는 개인 receipt 이미 폐기 | 재부여 금지. 최소 anti-replay fence로 재실행을 막고 개인정보 재생성 없이 수동 조정/STOP |

원장의 구현 저장소/인증/CAS·복원 admission 방식은 E8 추가 승인 대상이다. 일반 앱이 root 허가를 발급하거나 DB clone이 옛 generation으로 운영되는 경로를 허용하지 않는다. 복원은 네트워크 격리 상태에서 외부 세대를 먼저 증가시키고, 상태/폐기 목록 대조가 끝나기 전 앱/운영 연결을 열지 않는다. 호스팅 절차가 이를 보장하지 못하면 복원/실운영 Gate는 BLOCKED다.

## 모든 관리자 경로의 MFA와 세대

각 보호 요청은 서명·issuer/audience/만료 검증된 세션과 현재 provider identity, DB active/email-confirmed/restriction/Hold, 명시 capability, 설치 세대 및 session에 결합된 security epoch를 확인한다. 목록/상세 읽기도 예외가 아니다. 신규 epoch를 browser claim으로 받거나 현재 epoch로 token을 다시 포장하지 않는다. recovery/hold 해제 뒤에는 새로 검증한 session만 결합하고 옛 session ID를 새 epoch에 재결합하지 않는다. 기존 JWT가 provider refresh 전까지 aal2여도 거부한다. 이 거부 원칙은 세션 식별 기록의 무기한 보존 승인이 아니다. 만료된 자격의 현재 binding 부재도 거부 사유이며 식별 기록의 수명은 P8 운영 Gate에서 따로 결정한다.

보호 변경(044의 8개와 042 제재/이의 검토 포함)은 정확한 actor/capability/action/resource·저장 폼의 기존 버전·epoch에 결합한 새 MFA 확인을 요구한다. 하나의 확인을 다른 action에 소비하지 않는다. 재전송은 기존 receipt만 반환할 수 있으며 새 부작용을 만들지 않는다. 일반 조회에는 mutation token을 강요하지 않되 현재 MFA/session binding은 요구한다. P2 이외 확인의 구체적인 TTL/재인증 UX는 설계 리뷰에서 확정하며 정책 승인값으로 새 숫자를 발명하지 않는다.

일반 RPC는 provider가 검증한 JWT claim과 DB binding을 함께 검사한다. service-only Vault/proof 호출에는 **검증된 사용자 session·epoch·용도·resource·일회성 nonce를 결합한 비위조 증거**를 전달하고 DB에서 현재 상태를 다시 검사한다. user ID만 받거나 service role 자체를 사용자 MFA로 인정하지 않는다. 전용 verifier의 서명/키 또는 DB 발급 permit 경계는 E2/E7 리뷰에서 선택·고정한다. old overload를 남겨 우회하지 않는다. root operator credential은 어떤 app verifier/service에도 제공하지 않는다.

factor unenroll/re-enroll, 비밀번호 복구/재설정, provider 세션 철회에 대한 직접 Auth API 호출도 검사한다. 앱 UI를 거치지 않는 이벤트가 보호 요청보다 먼저 current epoch에 반영되거나 매 요청의 신뢰된 live 검사로 거부되어야 한다. async webhook 도착 지연만으로 즉시 차단을 주장하지 않는다. 실제 프로젝트에서 이 보장이 불가능하면 관리자 접근을 닫고 설계 차이/대안을 다시 승인받는다. Provider 내부 auth schema/trigger 사용을 검증 없이 선택하지 않는다.

## 긴급 차단과 민감 객체 전달

Hold 시작 transaction에서 대상 상태를 denied/closing으로 만들고 epoch를 회전시켜 새 보호 접근을 먼저 막는다. 외부 provider logout 실패에도 DB deny는 유지한다. 운영자는 상대의 동의나 마지막 관리자 수를 조건으로 삼지 않는다. Hold 해제·새 grant·factor reset·audit purge는 deny procedure에 없고 새 Recovery로만 처리한다.

`ADMIN_ACCESS_DENIED`와 `HOLD_COMPLETE`는 다르다. 후자는 기존 URL과 응답 경계까지 닫힌 경우만 선언한다. 전체 객체를 임의 삭제해 차단을 달성하지 않고 D-05 기한·논리 ID·내용·기존 audit를 보존한다.

**E7의 설계 후보:** 인증 원본 전용 private 전달 경계에서 매 요청 재인가하고 opaque proof ID만 노출한다. 기존 객체/모든 노출 버전·서명 경로를 inventory → 내용/해시/크기/MIME/기한 검증 → 새 전용 저장 위치에 복사·검증 → 이전 경로의 fresh 접근 폐쇄·영구 재사용 금지 → 전환 journal 완료 순으로 처리한다. 새 proxy만 추가하고 기존 객체를 남기는 방법은 불충분하다. 정확한 storage 무효화/버전/CDN 방식은 실제 topology에서 검증하며 새 bucket/전환/maintenance 파일은 별도 승인한다. Q&A Vault와 인증 증빙을 합치지 않는다.

인증 원본·침해 관리자 응답에는 보수적인 완료 후보를 적용한다: 새 admission 거부, 준비 중 응답 revalidation/abort, 이미 handoff되었거나 상태 불명인 durable permit은 **서버 응답 close/worker 정지 확인 전까지 closing 유지**. DB의 started flag나 Next after만으로 클라이언트 수신 완료를 주장하지 않는다. 이미 다운로드된 bytes는 회수 대상이 아니며 in-flight를 더 완화하려면 별도 정책 결정이 필요하다. 기존 Q&A public hide의 승인된 Policy B(실제 시작된 전송은 끝날 수 있음)는 그대로 유지하고 침해 moderator 경로에 자동 확대하지 않는다.

Range 재개·새 conditional 요청·304/cache 재사용, direct URL/anon/auth/bulk signed URL, CDN warm/cold/fresh origin, 배포 worker 장애를 각각 검증한다. 만료 대기만으로 완료하지 않는다. CDN이 없으면 local PASS와 hosted NOT_RUN을 나눠 적고 hosted 출시 Gate를 열지 않는다. worker 사망 증명 없는 timeout은 permit 해제 근거가 아니다. 폐쇄 실패는 denied/closing 상태로 남아 안전한 사용자 오류/운영 상태를 보여준다.

## 잠금과 수명주기

정적 현황: 041은 account→restriction→capability, 042는 ordered accounts→restriction→capability, 044는 ordered accounts→capability→restriction, 042 capability trigger는 capability→restriction, 041 이미지 재검증은 permit→account다. 지금 deadlock을 재현했다는 의미가 아니다. 다음 통일안과 모든 호출자를 **forward Migration**으로 검토한다.

1. roster/root/설치 세대 변경만 설치 singleton `FOR UPDATE`를 **먼저** 획득한다. Bootstrap/Hold/Recovery/창립자 탈퇴·cleanup/허용된 capability 변경에 공통이다. 기존 actor 계정 잠금 뒤 singleton을 새로 취득하는 경로를 금지한다.
2. 필요한 actor/target 계정을 UUID 오름차순으로 처음부터 필요한 모드로 잠근다. share→update 승격을 피한다. 이후 보안/session 상태 → capability(계정/이름 순서) → restriction → 업무 resource/version → delivery permit 순서를 후보로 고정한다.
3. 기존 041/042/044 helper와 capability-transition trigger의 실제 순서를 맞춘다. 허용된 capability DML은 wrapper에서 singleton/accounts를 먼저 확보한다. 직접 DML이 남으면 trigger가 뒤늦게 역순 잠금을 취득하는 해결책 대신 ACL/경로 설계를 수정한다. 일반 웹앱에는 그 wrapper 실행권이 없다.
4. revalidate_qna_evidence_delivery는 permit의 불변 ID를 비잠금으로 발견한 뒤 account/security/resource→permit 순으로 잠그고 모든 관계·active 상태를 재검사하는 후보를 검증한다. finish는 permit만 처리하고 account를 역순 대기하지 않는다. read/authorize_verification_proof도 reviewer/subject 순서를 확인한다.
5. Hold transaction은 deny/epoch를 commit하고 잠금을 놓는다. **account를 쥔 채 permit 종료/HTTP/provider/network를 기다리지 않는다.** drain/finalize는 짧은 새 transaction과 동일 순서에서 완료 조건을 다시 읽는다. 동시 Recovery가 closing 중 권한을 열 수 없다.

이 순서는 구현 승인 전 리뷰할 제안이며 실제 pg_locks/양순서 barrier/timeout/40P01에서 검증한다. 누락 함수·provider 내부 잠금·새 cycle을 발견하면 `SCOPE_REVIEW_REQUIRED`, 영향 범위 STOP. 교착 victim rollback을 성공으로 기록하지 않는다. 제한된 재시도는 기존 operation 상태 조회/사전조건 재검증을 거치며 확인 만료 후 apply하지 않는다.

| 사건 | 원자적 결과 / 다음 상태 |
| --- | --- |
| 일반 권한 변경 실수로 마지막 root 제거 | 거부; B에서는 일반 변경 API 자체 없음. 향후 승인된 B-2 변경도 이 규칙을 재검사 |
| 첫 창립자 자발적 탈퇴 | lifecycle withdrawn, admin epoch/binding 무효, roster departed/승인 제외, 기존 cleanup job을 함께 확정. 다른 적격 창립자만 임시 운영 |
| 마지막 또는 두 동시 탈퇴 | 탈퇴권 허용. 잠금 안에서 현재 적격 집합 재계산하여 0이면 RECOVERY_NEEDED. 자동 이전/탈퇴자 확인 재사용 없음 |
| 마지막/양측 긴급 Hold | capability 행 보존, deny/epoch 변경, 0명 허용. 원본/응답 폐쇄 미완료이면 closing |
| cleanup/provider identity 제거 | 이미 withdrawn임과 세대/roster 무효화를 확인·수렴. provider 삭제 실패가 앱 권한을 부활시키지 않음. archive identity/기존 attribution 보존 |
| Recovery / 새 임명 | 현재 lifecycle/restriction/roster/quorum/closing 확인. withdrawn/restricted 자동 해제 금지. 새 계정·퇴사자 대체는 별도 B-2 정책/승인 없으면 거부 |

일반 회원 탈퇴에 관리자 MFA/다른 사람 확인을 추가하지 않는다. 관리자 탈퇴도 사용자의 기존 탈퇴 권리를 무기한 hold/승인 대기로 막지 않는다. 즉시 DB 무효화와 민감 전송 closing을 별도 상태로 기록한다.

## Recovery와 외부 신뢰

합성 검증은 두 사람을 나타내는 독립 identity fixture `FounderA/FounderB`, 각각의 app 자격, 각각의 앱과 별도 보관된 operating credential, **앱·기존 operator 밖의 test-only infrastructure recovery authority**로 구성한다. private test harness가 생성한 비대칭 검증 키/issuer와 명시적 권한 registry로 확인 증거를 검증하며, 임의 `approved=true`나 동일 credential 두 번을 두 사람 확인으로 세지 않는다. 키/비밀은 process/private test storage에만 두고 로그/저장소에 남기지 않는다. 이는 실제 외부 승인자나 실제 인프라 소유권이 존재한다는 주장이 아니다.

| 흐름 | 합성 실행과 검증 |
| --- | --- |
| A 한 명 app 상실 | 대상의 새 identity evidence, 다른 창립자의 별도 운영 인증/확인, 새 사건/manifest. 의심 app 세션 승인 거부. 새 MFA/session 검증 뒤 현재 계정·제재를 유지하며 허용된 회복만 |
| B 양측 app 상실 | 양측 app session/MFA 사용을 실제 불가능하게 하고 유효한 두 독립 operating credential로 새 identity 확인·공동 사건 수행. app login dependency가 있으면 FAIL |
| C app + 기존 operator 상실 | 기존 app/operator 자격 모두 불능/폐기. 별도 test infrastructure authority에 남은 recovery trust로 두 identity 확인/적격 공동 확인을 검증하고 **제한된 새 execution credential**을 발급. 옛 credential은 모든 경로에서 거부. 새 자격도 고정 recovery operation만 실행 |
| 근거 없음/정족수 미달 | infrastructure authority도 상실, 한 사람 불참/탈퇴, forged issuer, expired/swapped confirmation이면 STOP/아무 grant 없음. 한 명 단독 자동 복구/숨겨진 계정 금지 |

흐름: 환경/새 incident 확인 → 잔여 관리자 deny 및 의심 operator 봉쇄 → 외부/DB receipt와 최신 generation 대조 → 대상 새 신원·새 MFA + 다른 적격 창립자 독립 확인 → 정해진 operation/현재 버전 아래 atomic recovery·epoch 회전 → 옛 모든 session/form/request/operator 거부 확인 → 새 세션만 활성화. 최초 Bootstrap 표지는 보존한다. 기존 적법 capability가 남아 있으면 보안 상태 회복과 신규 grant를 혼동하지 않는다.

실제 운영 Gate에는 발급 권한자, 보관자/장애 분리, 프로젝트/인프라 복구 권한의 실제 가용성, 각자의 strong 운영 인증·예비 수단, 정족수와 비참여 시 외부 신뢰 재설정 책임자가 필요하다. 이름/계정/비밀은 공개 GitHub에 수집하지 않는다. 한 명만 남은 정상 임시 운영과 한 명만으로 Recovery/새 root 임명이 가능하다는 주장은 다르다. 공급자 소유권까지 사라진 경우 복구를 보장하지 않는다.

## F-01–F-05 추적

모두 **High / OPEN — 설계·구현 검증 Gate**. 원본은 [PR33 독립 문서 리뷰 receipt](https://github.com/lgm645/aichive/pull/33#issuecomment-6239382497)다. 이번 정책 승인은 위험 수용/해결 PASS가 아니다.

| Finding / 정책 | 구체 불변식·예정 경계 | 실패 시 거부 | 필요한 환경 / Reviewer 증거 | 남은 운영 승인 |
| --- | --- | --- | --- | --- |
| F-01 / P3·P4 | Hold 완료 뒤 old Signed URL도 새 원본 불가. E7 전용 전달/old-path 폐쇄/permit와 기존 Q&A 경계 | 새 접근 deny, 폐쇄 미완료 closing; S-07 PASS 금지 | 실제 Storage/HTTP·가능한 CDN, V6; 이전 URL의 cache 없는 원본 byte/hash 부재, Range/conditional·동시 요청·전송 시간선, 전환 journal | E7 정확한 scope/아키텍처; 실제 topology·전환/기한 보존·in-flight 경계 승인 및 검증 |
| F-02 / P1·P6 | 앱/기존 operator 밖에 정당한 재발급 신뢰가 남음; 두 공동 창립자 확인. E8 authority/credential 분리 | 근거·정족수 부재 STOP; self-declaration/단독 복구 없음 | 실제 격리 Auth/DB + 별도 합성 authority, V8; 옛 자격을 제거한 뒤 새 자격 발급/허용/거부 transcript와 역할 ACL | 실제 프로젝트/인프라 복구 접근·발급자/보관자·책임·정족수 확인 |
| F-03 / P2·P3·P4 | 모든 읽기/쓰기/service 경로 현재 MFA/Hold/epoch; 옛 JWT가 해제 후 부활하지 않음. E1–E7 | provider 검증/신선도/event gap이면 거부; 구 overload 닫힘 | 실제 Supabase MFA/PostgREST/HTTP, V2,V4,V5; endpoint catalog, 직접 factor/reset·오래된 JWT·session ID·epoch 공격, 정상 새 세션 대조 | 실제 Auth 설정/TOTP·예비 수단, 5분 binding/즉시 변경 관측의 기술 확인 |
| F-04 / P2·P8 | DB/external 불일치와 restore generation rollback은 재Bootstrap 금지; 개인정보 폐기와 설치 fence 분리. E1/E8 | RESULT_UNKNOWN/QUARANTINED; 자동 재grant/개인정보 재생성 금지 | 실제 PG dump/restore+독립 원장 실패주입, V3,V9,V11; commit 전후 crash matrix/소비·세대 대조/폐기 후 restore assertions | 실제 외부 원장·backup 보존/폐기 주기, 책임자, retention 수치와 복원 admission |
| F-05 / P4·P5·P6 | normal last-root 거부, 자발 탈퇴·emergency deny 허용; 순서 통일, 계정 잠금 중 drain 대기 금지. E1/E6/E7 | 충돌/timeout은 rollback; deny·RECOVERY_NEEDED 유지, 무단 recovery 없음 | 실제 PG 다중 연결+HTTP, V7; pg_locks/wait graph/양순서 barriers·두 탈퇴·cleanup/hold/recovery race·기존 권리 회귀 | 인수/퇴사·사고 운영 절차, 1인 임시 운영 및 정족수 상실 시 책임자 |

## 12단계 실행 순서

**M1 이후의 실험/코드/DB 실행은 독립 설계 리뷰와 별도 사용자 구현 승인 후**다. 문서 리뷰에서 feasibility 검증을 요구하면 먼저 그 제한된 합성 실험 범위를 승인받는다. 이 계획의 순서는 실행 권한을 생성하지 않는다.

| 단계 | 기존 인터페이스 / 예상 파일 | 관측 산출물과 Gate |
| --- | --- | --- |
| 1. 사전 코드·schema·잠금 | 위 inventory, 001/004/010/012/035–044, E1–E9 | fetched base/HEAD/다른 writer, hash44, 실제 pg_proc/ACL·route 및 lock graph; 다음 migration 번호. F-03/F-05 누락·새 경계면 STOP |
| 2. 감사·Operation·Hold·Version | account_capabilities/restrictions + 제안 private 모델, E1/E2/E8 | schema/상태 전이/ACL/여섯 보존 목적/외부 fence 검토; synthetic atomic/denied/purge. P8 운영 기간은 채우지 않음 |
| 3. 기존 네 업무 MFA | unrestricted_capability_id/admin_form_context/require_fresh_admin/lock_account_sanction, E2–E7 | 모든 read/mutation/service RPC mapping, 5분/old JWT/factor 직접 변경 feasibility. 일반 회원 권리 회귀. 미해결이면 grant 단계 차단 |
| 4. Manifest/Operator 도구 | 새 prepare/status/apply-bootstrap/deny/recover와 외부 verifier, E8 | canonical digest/두 확인/expiry/issuer·역할 경계 negative tests. 자유 SQL/자유 target/capability 없음 |
| 5. 최초 원자적 설정 | account_capabilities/042 trigger/private operations, E1/E8/E9 | M3·M6–M9의 안전 경계가 준비된 뒤 격리 합성에서만 2×5. 기존 연결 유지, 실패 rollback·동시 한 성공·재시도 조회 V1/V3 |
| 6. 긴급 차단 | deny/Hold 상태 및 모든 기존 gate, E1/E2/E8 | 한 명/양측/마지막 denied, stored row 유지, 복원·reset 불가. COMPLETE는 M7 closure 검증 후 |
| 7. Signed URL/민감 전달 | authorize_verification_proof/signer/maintenance, begin/revalidate/finish_qna_evidence_delivery, E7 | 별도 scope/ADR 승인 먼저. old URL/direct/CDN/Range·in-flight V6, D-05·Q&A 보존. 미입증 COMPLETE 금지 |
| 8. 마지막 관리자·탈퇴 | withdraw_my_account/pending_account_cleanups/finish_account_cleanup/withdraw_verification, E1/E6 | ordered locks·atomic invalidation, 한 명 임시 운영/0명 상태·직접 RPC/cleanup 경쟁 V7 |
| 9. Recovery·백업 복원 | 새 recovery/credential authority/external fence, E1/E8 | A/B/C·근거 없음 STOP, dump/restore·폐기 후 재노출 방지 V8/V9/V11. Bootstrap marker 불변 |
| 10. Stage A 전체 격리 회귀 | sanctions/admin-freshness 및 42-suite runner, E9 | 실제 MFA/PG/Storage/HTTP, 390·320px, 001–044/forward recovery, V1–V12 개별 증거. mock으로 대체 금지 |
| 11. Independent Security Reviewer | full main...head, Task/ADR/이 계획/Evidence·재현 runner | 새로운 exact SHA 코드·행동 리뷰, 재현/한계/High 판정 기록. 수정 시 새 SHA 재리뷰; self-test 대체 금지 |
| 12. PR 및 출시 Gate | 최종 Evidence/Task, 기존 CI·운영 runbook | 코드/최종 HEAD CI·원격 clean 확인. PR/Ready/merge는 당시 승인, 실제 grant/배포는 운영 조건과 별도 실행 승인. 이번 문서는 Draft만 |

M5는 구현 단위의 위치이며 **활성화 순서**가 아니다. 먼저 M2–M4/M6–M9의 보안 경계를 구현·검증하고 나서 M5 Bootstrap을 수행한다. 통합 테스트용 최소 fixture도 승인된 합성 환경 안에서만 사용하고 실제 운영 경로 성공으로 기록하지 않는다.

## 검증 환경과 V matrix

현재 문서 검증은 WORKFLOW의 safe memory 환경으로 npm ci/Harness/Diff만 수행하고 PR CI를 확인한다. 미래 구현은 Node24.11.1/npm11.6.2와 저장소 pin을 재검사한다. `.node-version` 변경은 별도 범위다. 새 generated loopback stack/새 포트/합성 계정·증빙만 사용하고 기존 dev/reviewer volume·backup은 보존한다. `tests/auth/integration/local-stack.ts`/`target.ts`의 허용 tag와 loopback/project guard가 새 Issue32 stack을 거부하면 그 좁은 변경을 먼저 승인한다. 기존 stack을 재사용하여 우회하지 않는다.

| ID | 실제 시나리오·필수 관측 | 환경 / 연결 S |
| --- | --- | --- |
| V1 | 서로 다른 두 합성 identity/계정 각각 5개, 0/일부 적법 기존 연결, 최종10/신규수 분리; 부적격·같은 사람/ID·세 번째 계정 거부 | Auth+PG; S01/02 |
| V2 | P2 5분 경계 직전/동일/초과·lock 대기 만료·clock skew, MFA 새 challenge/도용·재사용·factor 제거/재등록·password reset/recovery·refresh·old JWT/epoch | 실제 Supabase Auth/TOTP+PG/HTTP; S01/08, F03. fixture 시계만으로 provider freshness 입증 금지 |
| V3 | 각 write/audit/consume/receipt 단계 실패, concurrent Bootstrap, disconnect 전후, 같은 요청 조회/다른 digest·새 ID 거부, 외부 예약/최종화 장애 | 실제 PG 다중 연결+외부 원장; S02/03 |
| V4 | anon/authenticated/service/deny/bootstrap/recovery role의 함수 overload/직접 DML/RLS/SET ROLE/상속·search_path·SQL injection·self/peer grant·capability 교차 | 실제 PG/PostgREST/HTTP; S04/05/12 |
| V5 | 인증·공지·Q&A·제재의 모든 read/write/queue/detail/proof/image, 기존8 mutation+제재별 ABA, missing/duplicated/forged/mixed form, fresh 대조군 | 실제 Auth/PG/HTTP; S05/06/08 |
| V6 | Hold 한 명/양측/마지막, 이전 anon/auth/bulk Signed URL·direct Storage·fresh origin·CDN warm/cold·Range/If-None-Match/304·동시 request·실제 전송 시작·disconnect/worker failure | 실제 Storage/HTTP/가능한 hosted CDN; S06/07. topology별 PASS와 NOT_RUN 분리 |
| V7 | 양순서 grant/revoke·withdraw/cleanup·hold/recover·두 동시 탈퇴·actor/subject 교차, lock barrier/pg_locks·deadlock/timeout, last-root 실수 거부/정당한0명 | 실제 PG 다중 connection+HTTP; S08/09, F05 |
| V8 | A/B/C recovery, 양쪽 app 불능, 기존 operator 불능, 새 외부 신뢰 기반 issuer만 교체 가능; 한 명 불참·departed·trust 부재/old credential/위조 승인 거부 | 실제 Auth/PG + 독립 합성 authority; S10, F02 |
| V9 | DB commit 전/후 crash, 외부 receipt 유실/상충, 완료 전 backup 복원, generation rollback/clone/restart, provider 상태 mismatch | 실제 PG dump/restore+외부 원장; S03/10/11, F04 |
| V10 | 001–044 hash, full Stage A 42-suite 및 아래 추가 tests, 일반 권리·D05 원본/기한·Q&A 역사/평가/Policy B·notice ID/feed 회귀, 신규 migration forward/failure/retry/restore | 실제 PG/Auth/Storage/HTTP + memory; S09/13 |
| V11 | 여섯 데이터 종류의 무권한 접근/변조/삭제/truncate, 승인된 합성 purge/unlink, 외부 receipt/backup 폐기 후 개인정보 복원 차단, anti-replay fence 잔존 | 실제 PG/별도 원장·backup; S11/13. 실제 기간 승인 아님 |
| V12 | 키보드·오류·만료/재확인·Hold/Recovery Needed·탈퇴 안내, 390px/320px overflow/대비/포커스, 로그·URL 비밀 누출 없음; exact code/최종 HEAD CI·새 리뷰 | 실제 Next HTTP/브라우저 + CI; S14 |

일반 quality 명령은 `npm ci --no-audit --no-fund`, `npm run check:harness -- --fixtures`, `npm run typecheck`, `npm test`, `npm run build`이며 반드시 memory 환경에서 수행한다. 구현 단계에는 full/production `npm audit`와 scoped secret scan도 기록하되 새 취약점의 자동 upgrade는 하지 않는다. CI workflow는 main push/PR/수동 실행이며 branch push만으로 CI 성공을 가정하지 않는다.

미래의 실제 회귀 명령은 `node --conditions=react-server --import tsx tests/auth/integration/sanctions-regression.ts <group>`의 `provider`, `http`, `browser`, `migrations`, `security` 다섯 그룹(현재 8+9+9+8+8=42 suites)이다. **여기에 별도로** `sanctions.ts`, `sanctions-http-browser.ts`, `admin-freshness.ts`, `admin-freshness-http.ts`, `admin-freshness-races.ts`, `admin-freshness-images.ts`, `admin-freshness-browser.ts`, `admin-freshness-migrations.ts`(모두 `tests/auth/integration/`)와 E9 신규 검증을 실행한다. 42-suite runner만으로 #28/044 전체를 실행했다고 하지 않는다. scripts/test.mjs의 recursive discovery 포함 여부도 확인한다. 모든 실제 명령은 isolated target guard 통과 후에만 실행한다.

결과 receipt는 시간/환경 버전/topology/base·subject SHA/S·V ID/command/exit/PASS·FAIL·NOT_RUN·BLOCKED/관측된 상태 변화·부작용 없음/한계를 기록한다. 비교 전후 row count/hash/operation/version 및 redacted HTTP 상태를 포함하되 OTP/세션/token/원본 proof/개인 식별 로그는 보관하지 않는다. 합성 전체 rollback의 기존 행 보존, old URL의 새 bytes 부재, old credential 거부를 assertion으로 확인한다. 단순 파일 존재·UI 숨김·응답 200만으로 통과하지 않는다.

## 복원·되돌리기·승인 경계

새 SQL은 forward-only며 이미 적용된 과거 파일을 수정하지 않는다. 코드 rollback으로 새 DB guard를 우회하지 않게 호환 불가 구버전은 관리자 접근을 닫는다. grant 후에 UI만 구버전으로 되돌려 안전해졌다고 하지 않는다. 실패 시 우선 deny/격리, operation status 조사, 증거 보존, 승인된 forward repair/recovery 순으로 처리한다. DB dump 복원은 Auth/Storage/external ledger의 원자적 복원이 아니다.

복원 시 개인 연결/상세 사유/승인 자료의 폐기 목록 또는 키 폐기 상태를 독립적으로 대조해 이미 지운 정보를 재노출하지 않는다. 재식별 가능한 tombstone/hash 자체도 P8 운영 정책 대상이다. 최소 설치 anti-replay 기록에 개인정보를 끼워 넣어 영구 보존하지 않는다. 실제 보존·폐기 정책과 기술이 충돌하면 운영을 열지 않고 별도 결정한다.

독립 설계 Reviewer는 이 문서의 **후보 설계와 미확정 경계**를 심사한다. 설계 PASS/조건부/FAIL과 scope 결정을 별도 기록하며 필요 feasibility 실험은 별도 승인된 제한 작업으로 한다. 실제 구현 수용에는 V matrix와 새 독립 코드/행동 리뷰가 다시 필요하다. 현재는 문서 Draft PR과 최신 SHA 전달에서 STOP한다.

## 공식 Provider 문서 확인과 한계

2026-10-18 읽은 [Supabase MFA](https://supabase.com/docs/guides/auth/auth-mfa)는 TOTP/challenge/verify와 앱·DB 집행을 설명하며 factor 해제 뒤 AAL 하향이 refresh까지 지연될 수 있음을 설명한다. [challengeAndVerify](https://supabase.com/docs/reference/javascript/auth-mfa-challengeandverify)는 SDK API 참고다. 이 문서들은 AICHIVE의 5분 manifest binding 또는 모든 직접 factor 변경에 대한 즉시 epoch 집행을 입증하지 않는다.

[Storage 다운로드](https://supabase.com/docs/guides/storage/serving/downloads), [Smart CDN](https://supabase.com/docs/guides/storage/cdn/smart-cdn)은 서명 URL/캐시 동작 검토 자료다. 앱 proxy 추가가 이미 발급된 URL을 무효화한다는 근거로 사용하지 않는다. 실제 프로젝트 버전·설정·CDN·권한·복구 결과는 **NOT_RUN**이다.

## 접근 변경 기록

- 2026-10-18: PR33의 미선택 추천안에서 사용자 승인 P1–P6/P8 기본 정책으로 전환했다. 경로 B/P7 유예는 유지한다. 구 문서와 독립 리뷰 원문은 삭제하지 않는다.
- 2026-10-18: P5의 한 명 임시 운영·마지막 탈퇴 허용을 구체화하고, P6의 근거/정족수 부재 STOP을 합성 trust-loss 시나리오에 추가했다. F01/F03/F04/F05에 endpoint·외부 원장·잠금 후보와 검증을 연결했다. 이 선택은 독립 설계/아키텍처 승인 완료를 뜻하지 않는다.

## 기술 설계 해결 — 현재 실행 계획

2026-10-19 · 기준 main `f77815f1777e5afad14dd121a6a9eb075dc366cb` · branch `chore/32-technical-design-resolution`.

**ISSUE32_TECHNICAL_DESIGN_BLOCKED_PENDING_FEASIBILITY**. 위 PR34 정책 계약 이력은 보존한다. 현재 기술 선택은 [ADR0004](../decisions/0004-admin-security-protocol.md), [ADR0005](../decisions/0005-verification-proof-delivery.md), [Surface](../security/ISSUE32_ADMIN_SURFACE.md), [Lock Graph](../security/ISSUE32_LOCK_GRAPH.md), [Storage 전환 절차](../development/ISSUE32_STORAGE_TRANSITION.md)가 구체화한다. 아래 E1–E9가 위의 포괄적인 후보 표를 이번 설계에서 대체한다. **현재 코드 allowlist는 0개**다. 파일을 제안한 것은 생성·수정·실행 승인이 아니다.

### E1–E9 정확한 후보 파일과 최소 구현 경계

모든 행은 `SCOPE_REVIEW_REQUIRED`다. 기존 파일은 기준 SHA에서 존재를 확인한 후보, 신규 파일은 아직 없는 제안이다. 경로를 줄이거나 디렉터리 전체를 허용하지 않는다. 각 E의 테스트 파일은 E9의 공통 실행 계약을 함께 따른다. 두 ADR 이외의 새로운 Provider/인프라/배포/의존성 선택이 필요하면 별도 ADR 또는 이 ADR의 재리뷰와 정확한 allowlist 변경이 선행한다.

#### E1 — Forward DB 경계

| 구분 | 정확한 후보 / 책임 |
| --- | --- |
| 신규 M45 | `supabase/migrations/202610190045_admin_security_state.sql` — private root/roster/security state/session binding/operation/receipt/audit·목적별 identity link와 ACL 기반. accounts/account_capabilities/operational_restrictions의 기존 ID·버전 의미 유지 |
| 신규 M46 | `supabase/migrations/202610190046_admin_session_guards.sql` — current Provider projection, admin guard, action confirmation/요청 permit, 기존 보호 reads·mutation의 guard와 stale form 검사. 기존 overload의 EXECUTE revoke 또는 drop |
| 신규 M47 | `supabase/migrations/202610190047_private_proof_delivery.sql` — verification_proofs와 별도 object map/conversion journal/retired path, proof metadata·permit·claim/revalidate/finish, Q&A moderator permit 연동 |
| 신규 M48 | `supabase/migrations/202610190048_security_operations.sql` — confirmation/ledger inbox import, bootstrap/deny/recovery/status/finalize, external certificate와 원자 final10/receipt 소비. 임의 DML 또는 범용 위임 함수 없음 |
| 신규 M49 | `supabase/migrations/202610190049_ordered_security_lifecycle.sql` — 기존 함수의 ordered prefix, 탈퇴/cleanup/recovery/retention/trigger·Evidence closure의 순서 통합 |
| 기존 변경 | `tests/auth/migration-hashes.json` — 승인 후 새 SQL의 hash만 추가. 기존44개 entry와 SQL bytes는 불변 |
| 실제 현재 경계 | 041 unrestricted_capability_id,042 require_sanction_manager/lock_account_sanction/sanction_capability_transition,044 admin_form_context/require_fresh_admin 및8 mutation;010 authorize_verification_proof,004 withdraw_my_account/consume_my_password_recovery,001 finish_account_cleanup. 전체 protected RPC/overload는 Surface 표, 추가 trigger/closure/maintenance 함수는 Lock Graph §2–6의 명시 목록 |
| 테스트 | 신규 `tests/auth/integration/admin-security-migrations.ts`, `tests/auth/integration/admin-security-races.ts`, `tests/auth/integration/admin-security-acl.ts`; 기존 `tests/auth/migration.test.ts`의 기존 hash 불변 확인 |

번호·날짜는 현재 main의044 다음을 위한 **정확한 이름 후보**이며 예약이 아니다. 미래 main/catalog를 재확인하여 충돌 시 새 정확한 이름을 리뷰한다. M45→M49의 중간 배포는 관리자 ingress가 닫힌 상태에서만 허용하며 M49/guard/Storage 전환/검증 receipt 전에는 Bootstrap apply 금지다. M46이 참조하는 객체는 M45 또는 같은 migration에서 먼저 정의한다. PG 함수 의존/DDL lock/ACL·Provider schema/PF-02/06 결과에 따라 분할 변경이 필요하면 STOP하고 이 범위를 다시 승인받는다. SQL은 이번에 작성하지 않는다.

#### E2 — 공통 세션·폼·인가 계약

- 신규: `src/auth/admin-security.ts`, `src/platform/auth/admin-mfa.ts`.
- 기존 변경 후보: `src/auth/admin-freshness.ts`, `src/auth/public.ts`, `src/platform/auth/server.ts`, `src/app/auth/context.ts`, `src/app/admin-fields.tsx`.
- 확인한 경계: AdminContext/ResourceAdminContext/adminFields/resourceAdminFields, adminMutationArgs/resourceAdminMutationArgs, getUser 기반 request client. 새 guard 결과 DTO와 session binding/epoch/action-confirmation 참조를 기존 저장 폼의 grant/restriction/resource 버전에 **추가**한다. 현재 값으로 오래된 폼을 재작성하지 않는다. MFA adapter의 직접 challenge/verify와 작업 확인은 ADR0004의 subject/session/digest/nonce 계약을 사용한다.
- 최소 범위: 공통 parser/DTO·본인 세션의 MFA 확인과 목적 제한 RPC transport. `src/proxy.ts`를 인가 경계로 변경하는 것은 선택하지 않는다. 현재 cookie refresh를 전면 인증 정책으로 바꾸지 않는다. Provider hook/내부 schema 접근은 M46과 PF-01/02 의존이며 지원되지 않으면 BLOCKED다.
- 테스트: 신규 `tests/auth/admin-security.test.ts`, 기존 `tests/auth/admin-freshness.test.ts`, 신규 `tests/auth/integration/admin-security-provider.ts`, `tests/auth/integration/admin-security-http.ts`.
- 미확정/ADR: ADR0004; Provider projection·전체 인증 변경 검출·Verifier와 앱의 같은 session 전달/작업별 확인 UX는 PF-01/02와 독립 리뷰를 통과해야 한다. 새 패키지/프록시/외부 event hook 파일은 이 후보에 암묵 포함되지 않는다.

#### E3 — Verification 관리자 경로

- 기존 변경 후보: `src/auth/verification.ts`, `src/app/account/verification/actions/route.ts`, `src/app/account/verification/reviewer/page.tsx`, `src/app/account/verification/reviewer/[id]/page.tsx`, `src/app/account/verification/reviewer/layout.tsx`.
- 신규 앱 파일: 없음. 확인한 RPC는 has_verification_reviewer/reviewer_verifications(uuid)와 decide_verification/revoke_verification이다. reviewerApplications는 같은 reviewer_verifications에 nullable application ID를 전달해 목록/상세를 구분한다. 정확한 overload는 Surface와 구현 시작 catalog를 대조한다.
- 선택: verification_reviewer의 G/M, queue/detail/form·mutation의 현재 상태 검사. proof 경로/metadata는 E7로 분리한다. 제출자 본인의 신청/취소·D-05 기한은 변경하지 않는다.
- Forward: M46/M47/M49. 테스트: 기존 `tests/auth/verification-review.test.ts`, `tests/auth/verification-request.test.ts`; 신규 `tests/auth/integration/admin-security-http.ts`, `tests/auth/integration/admin-security-browser.ts`.
- PF-01/02/06, ADR0004/0005. reviewer와 subject가 다른 계정인 lock 순서, saved form과 직접 RPC 모두 검증하기 전 구현 수용 불가.

#### E4 — Notice 관리 분기

- 기존 변경 후보: `src/notices/management.ts`, `src/notices/requests.ts`, `src/notices/read.ts`, `src/notices/public.ts`, `src/notices/subscriptions.ts`, `src/notices/default-catalog.ts`, `src/app/notices/manage/page.tsx`, `src/app/notices/manage/catalog/route.ts`, `src/app/notices/sources/[id]/page.tsx`, `src/app/notices/actions/route.ts`.
- 신규 앱 파일: 없음. 실제 my_notice_access/is_manager/get_my_notice_source/list_notice_source_requests/get_notice_default_sources, review_notice_source_request/manage_notice_source/set_notice_default_sources와 source_requests/source_audit/default_sources가 경계다. subscriptions의 관리 context와 default-catalog의 can_manage 분기도 포함한다.
- 선택: notice_source_manager의 G/M; 혼합 공개/본인 DTO에서 관리자 필드만 guard 후 생성. 관리 권한 없는 일반 목록·피드·구독은 기존 동작을 유지한다. scraper/식별자/first_seen_at/link/cooldown 변경 없음.
- Forward: M46/M49. 테스트: 기존 `tests/notices/requests.test.ts`, `tests/notices/catalog.test.ts`; 신규 `tests/auth/integration/admin-security-http.ts`, `tests/auth/integration/admin-security-browser.ts`.
- PF-01/02/06, ADR0004. mixed read가 account부터 잠근 뒤 guard를 부르는 기존 prefix를 바꿔야 한다. 표 밖 feed/ingestion 변경이 필요하면 별도 scope 리뷰다.

#### E5 — Q&A moderation·Account sanctions

- 기존 변경 후보: `src/qna/moderation.ts`, `src/app/qna/moderation/page.tsx`, `src/app/qna/moderation/[id]/page.tsx`, `src/app/qna/moderation/forms.tsx`, `src/app/qna/moderation/actions/route.ts`, `src/app/qna/reports/request.ts`, `src/admin/sanctions.ts`, `src/auth/sanctions.ts`, `src/auth/sanction-request.ts`, `src/app/admin/account-sanctions/page.tsx`, `src/app/admin/account-sanctions/[id]/page.tsx`, `src/app/admin/account-sanctions/actions/route.ts`, `src/app/account/sanctions/ui.tsx`.
- 신규 앱 파일: 없음. 실제 moderator_id/require_moderator, queue/case/moderate/finalize/reconsideration; require_sanction_manager/queue/case/action/manage_account_sanction/review_account_sanction_appeal 및 report_cases/content_visibility/operational_restrictions/appeal state가 경계다.
- 선택: qna_moderator와 account_sanction_manager를 분리한 G/M. 공용 sanctions UI의 관리자 버튼·saved precondition만 보강하며 본인 appeal·일반 reconsideration은 관리자 MFA로 막지 않는다. privileged target 제재 거부 유지. moderator image는 E7이다.
- Forward: M46/M49. 테스트: 기존 `tests/qna/moderation-ui-request.test.ts`, `tests/auth/sanction-request.test.ts`; 신규 `tests/auth/integration/admin-security-http.ts`, `tests/auth/integration/admin-security-races.ts`.
- PF-01/02/06, ADR0004/0005. 일반 create_qna_answer/trigger의 잠금 승격 후보는 M49의 별도 scope review 항목이며 Q&A 제품 기능 확장이 아니다.

#### E6 — 본인 MFA 상태·자발 탈퇴

- 신규: `src/app/account/security/page.tsx`, `src/app/account/security/actions/route.ts`.
- 기존 변경 후보: `src/auth/withdrawal.ts`, `src/platform/auth/lifecycle-admin.ts`, `src/app/account/withdraw/page.tsx`.
- 실제 withdraw_my_account/finish_account_cleanup/pending cleanup와 Auth admin.deleteUser, signOut(global)의 DB→Provider 분리가 경계다. 선택 인터페이스는 본인 MFA 확인·현재 binding 상태·HELD/RECOVERY_NEEDED 안내, 자발 탈퇴 commit 후 cleanup 재시도다. 독립 운영 credential 발급/Recovery apply UI·범용 grant UI를 만들지 않는다.
- Forward: M46/M49. 테스트: 기존 `tests/auth/withdrawal.test.ts`, `tests/auth/cleanup-queue.test.ts`; 신규 `tests/auth/integration/admin-security-recovery.ts`, `tests/auth/integration/admin-security-browser.ts`.
- PF-01/02/05/06, ADR0004. 두 founder 동시 탈퇴/마지막0명 허용과 departed quorum 제외를 실제 검사한다. 일반 Auth factor 관리 변경의 검출 책임은 UI가 아니라 PF-02의 live guard다. E2와 별도 verifier origin 사이의 세션·CSRF UX를 미확정 상태로 구현하지 않는다.

#### E7 — 보호 원본 전달·전환

- 신규: `src/platform/auth/verification-delivery.ts`, `src/platform/auth/verification-transition.ts`, `scripts/verification-proof-transition.ts`.
- 기존 변경 후보: `src/app/account/verification/proof/[id]/route.ts`, `src/platform/auth/verification-storage.ts`, `src/platform/auth/verification-config.ts`, `src/platform/auth/verification-maintenance.ts`, `src/auth/verification-maintenance.ts`, `src/platform/qna/evidence-vault.ts`, `src/platform/qna/evidence-vault-contract.ts`, `src/app/qna/evidence/[id]/route.ts`.
- 실제60초 proofSigner/302·authorize_verification_proof, Q&A begin/revalidate/finish 및 after callback, verification cleanup/retention이 경계다. 선택은 ADR0005의 B: 새 전용 private bucket으로 검증된 mapping 전환, **전체 old path/CDN 폐쇄 증명 후** permit 기반 전송. 단순 proxy 교체는 불충분하다.
- 최소 범위: MIME metadata부터 G, 사용자 JWT로 P 발급→전용 worker claim→fetch/hash/revalidate→handoff→관측된 server close. Range 거부/조건부 캐시 미사용. Q&A public Policy B와 기존 D-05 삭제 기한·logical ID 보존. immutable old object_name을 수정해 전환 이력을 지우지 않는다.
- Forward: M47/M49. 테스트: 기존 `tests/auth/verification-storage.test.ts`, `tests/auth/verification-maintenance.test.ts`, `tests/qna/vault-permits.test.ts`; 신규 `tests/auth/integration/admin-security-storage.ts`, `tests/auth/integration/admin-security-delivery-races.ts`.
- PF-03/06 및 ADR0005/Storage runbook 필수. 현재 **PROVIDER_FEASIBILITY_BLOCKED**. 공급자가 전체 CDN closure를 증명할 수 없거나 응답 close/worker fence를 관측할 수 없으면 HOLD_COMPLETE를 구현 승인하지 않는다. 별도 delivery server/새 CDN/호스팅 config·패키지는 추가 ADR/정확한 scope와 승인이 필요하다.

#### E8 — 독립 verifier·operator·외부 원장

- 신규: `tools/admin-security/verifier-server.ts`, `tools/admin-security/confirmation-page.ts`, `scripts/admin-security.ts`, `src/admin/security-manifest.ts`, `src/platform/admin/security-operator.ts`, `src/platform/admin/security-db.ts`, `src/platform/admin/security-ledger.ts`, `src/platform/admin/security-credentials.ts`, `docs/development/ADMIN_SECURITY.md`.
- 기존 변경: 이 후보 단계에서는 없음. 아직 없는 verifier/ledger를 기존 기능으로 표현하지 않는다. 기존 account/capability/cleanup/Stage A ACL과의 연결은 E1의 제한 함수만 사용한다.
- 선택: ManifestCoreV1/ConfirmationReceiptV1/LedgerPermitV1, separate origin의 명시 확인, 제한 역할의 inbox import와 apply/status, 외부 linearizable CAS·one dispatch·unknown quarantine. app bundle에서 operator/verifier 모듈 import 금지. CLI에는 임의 SQL·사람 검색·DB URL override·bootstrap reset이 없다.
- Forward: M45/M48/M49. 테스트: 신규 `tests/auth/admin-security-manifest.test.ts`, `tests/auth/integration/admin-security-bootstrap.ts`, `tests/auth/integration/admin-security-recovery.ts`, `tests/auth/integration/admin-security-ledger.ts`, `tests/auth/integration/admin-security-acl.ts`.
- PF-01/04/05/06, ADR0004. 파일명은 adapter 경계만 제안한다. 외부 원장 제품, keystore/issuer, deployment ingress/restore fence, 실제 발급/보관 책임자, dependency·infra 파일은 **미선정**이다. 이들을 채우지 못하면 E8 구현·운영을 시작하지 않는다. 합성 자격은 실제 Recovery Authority의 증거가 아니다.

#### E9 — 격리 검증 경계

| 구분 | 정확한 파일 후보 |
| --- | --- |
| 신규 단위/계약 | `tests/auth/admin-security.test.ts`, `tests/auth/admin-security-manifest.test.ts` |
| 신규 실제 Auth/HTTP/UI | `tests/auth/integration/admin-security-provider.ts`, `tests/auth/integration/admin-security-http.ts`, `tests/auth/integration/admin-security-browser.ts` |
| 신규 DB/역할/동시성 | `tests/auth/integration/admin-security-migrations.ts`, `tests/auth/integration/admin-security-acl.ts`, `tests/auth/integration/admin-security-races.ts` |
| 신규 Storage/응답 | `tests/auth/integration/admin-security-storage.ts`, `tests/auth/integration/admin-security-delivery-races.ts` |
| 신규 운영/복원 | `tests/auth/integration/admin-security-bootstrap.ts`, `tests/auth/integration/admin-security-recovery.ts`, `tests/auth/integration/admin-security-ledger.ts` |
| 신규 격리 fixture | `tests/auth/integration/admin-security-fixture.ts` — run nonce/생성한 대상·synthetic authority·barrier/cleanup ownership만. 운영 target/기존 DB fallback 금지 |
| 기존 변경 후보 | `tests/auth/integration/local-stack.ts`, `tests/auth/integration/target.ts`, `tests/auth/integration-target.test.ts`, `tests/auth/admin-freshness.test.ts`, `tests/auth/verification-review.test.ts`, `tests/auth/verification-request.test.ts`, `tests/auth/sanction-request.test.ts`, `tests/auth/withdrawal.test.ts`, `tests/auth/cleanup-queue.test.ts`, `tests/auth/verification-storage.test.ts`, `tests/auth/verification-maintenance.test.ts`, `tests/notices/requests.test.ts`, `tests/notices/catalog.test.ts`, `tests/qna/moderation-ui-request.test.ts`, `tests/qna/vault-permits.test.ts` |

`local-stack.ts`는 현재 `issue28-[a-f0-9]{12}` 생성 tag만 허용한다. #32용 generated tag/realpath/ownership 확인을 좁게 추가하기 전에 기존 폴더나 개발 volume을 새 시험으로 쓰지 않는다. `target.ts`는 loopback HTTP/DB와54321/54322/54324 포트·postgres DB를 고정한다. 포트 충돌이면 기존 stack을 임의 중단/재사용하지 않고 STOP한다. 필요한 추가 port 변경은 정확한 test guard와 scope를 다시 리뷰한다.

`scripts/test.mjs`는 현재 `tests` 아래 `*.test.ts`를 재귀 발견한다. 위 신규 unit test를 위해 그 스크립트나 package/workflow를 바꿀 필요가 확인되지 않았다. 실제 integration 파일은 별도 명시 opt-in runner이며 일반 CI에 Auth/Storage 실행을 끼워 넣지 않는다. 기존 Stage A42-suite+추가044/Policy B 회귀 목록은 위 V10을 유지하고, 새 보안 contract tests로 대체하지 않는다.

### PF-01–PF-06 제한 실험 계약 — 전부 NOT_RUN

현재 사용자는 문서만 승인했다. 아래는 **후속 사용자 승인에 제시할 최소 실험 범위**다. 이번 작업에서 계정/키/DB/SQL/Storage를 생성하거나 연결하지 않는다. 실험 전 정확한 파일 allowlist, 임시 환경 소유권, 종료·폐기 절차와 사용 가능한 authority를 별도 계약으로 승인받아야 한다.

공통 후보 환경은 Node24.11.1/npm11.6.2, repository-pinned Supabase SDK2.117.2/CLI2.120.0과 **그 CLI가 실제 선택한 Auth/PostgreSQL/Storage 이미지 digest를 실행 전 기록한** loopback stack이다. 임시 `.recon/issue32-<run nonce>`는 추후 승인된 fixture가 새로 생성한 경로·volume만 사용하며 테스트 후에도 ownership 검증 없이 지우지 않는다. 공식 문서/master source를 설치 이미지 대신 쓰지 않는다. 합성 계정·TOTP·키는 허용된 시험 안에서만 만들고 OTP/secret/JWT/원본/전체 로그를 Git/GitHub에 남기지 않는다. Hosted CDN 시험은 loopback으로 대체할 수 없으며 별도 빈 비운영 project 승인 없이는 NOT_RUN이다.

| ID / 최소 환경·대상 | 실험과 통과 assertion | 실패·추가 승인 경계 |
| --- | --- | --- |
| PF-01 MFA/manifest/clock | 두 합성 user/session/verified TOTP로 실제 challenge→verify와 반환 session/factor를 대조. explicit accept 누락/nonce·digest·actor/session/factor/issuer 변조와 교차 origin·CSRF 거부. 같은 operation 두 확인, deadline 직전/동일/이후 및 lock 후 만료, clock rollback/불명, Provider 성공+DB 등록 실패, commit 직전 지연. 필요한 field/서명·time uncertainty와 commit 시각을 분리 관측 | API에 없는 값을 추정하거나 OTP 성공만으로 승인 처리하면 FAIL. 같은 session 전달과 DB clock/최종300초 상한을 입증하지 못하면 SCOPE_REVIEW_REQUIRED. mock clock만으로 Provider PASS 금지. E1/E2/E6/E8/E9 |
| PF-02 current auth/DB binding | 설치 image의 pg_catalog/역할에서 최소 projection 가능성을 확인. factor 추가/제거/재등록·reset·password recovery·ban·logout·session expiry/inactivity/timebox·refresh·동시 직접 Auth/admin API를 실행하고 이벤트를 일부러 누락. 각 Surface read/write/direct RPC/worker claim이 현재 live 상태와 직렬화되어 old effect0, 새 epoch 자동 rebind0. AAL/factor/AMR와 Provider 설정을 실제 확인 | 내부 schema 접근 미지원, factor-set phantom/일시 변경 누락, 세션 정책/직접 변경 경로 미검출 또는 Provider lock cycle이면 BLOCKED. webhook 추가만으로 해결했다고 하지 않음. alternative auth gateway는 새 아키텍처 승인. E1–E7/E9 |
| PF-03 old URL/CDN/응답 | runbook T0–T9 및 HTTP matrix. synthetic old signed URL의 warm/cold/CDN/direct/bulk/transform 경로를 만든 뒤 copy integrity·old origin retire·전체 edge closure acknowledgement/범위 대조. fresh network request가 hold-complete 뒤 bytes0. Range/conditional/head, response handoff/abort/worker kill/orphan fence를 실제 network timeline으로 관측 | local Storage 결과를 hosted CDN PASS로 확대 금지. 관측 probe 일부/TTL 대기는 전체 폐쇄 증명 아님. closure API/worker close 증명 불가면 PROVIDER_FEASIBILITY_BLOCKED. 새 server/CDN 필요 시 추가 ADR/파일 승인. E1/E3/E7/E9 |
| PF-04 ledger/crash/restore/disposal | DB와 다른 복원 단위의 시험 ledger, CAS 충돌·dispatch 모든 crash 지점과 응답 유실. final10/receipt/consume는 all-or-nothing, 외부 실패 때 새 grant0. 실제 시험 backup/clone을 network 격리에서 복원하여 외부 generation/instance fence 및 disposed identity/proof 재노출0, 옛 permit/rebootstrap0. 원장도 복원했을 때 admission이 거부되는 부정 사례 | ledger 제품/CAS durability·독립 backup/ingress·비복원 키를 검증하지 못하면 BLOCKED. hosted 복원 제어권은 별도 빈 환경 승인 필요. 실제 P8 기간은 결정하지 않음. E1/E8/E9 |
| PF-05 actor/issuer/recovery ACL | 시험에서만 새 synthetic issuer/역할/자격을 생성. Actor matrix의 각 operation×resource×credential 부정 사례, anon/authenticated/service_role/SET ROLE/membership/default EXECUTE/DML/TRUNCATE 검사. A–E와 issuer rotation/revocation, 한 명 불참·departed·양측 앱/operator 상실·Authority 부재에서 STOP. 응급 deny는 원장 outage에도 commit | 합성 신원/키 결과는 실제 운영 책임자·실제 사람/자격 보유 증거 아님. 운영 재발급 authority가 없는데 단독 승인·self-declaration으로 회복하면 FAIL. E1/E8/E9 |
| PF-06 PG 전체 잠금/rollback | 실제 PG C0/C1/C2/C3, Lock Graph L01–L11과 현재 pg_proc/trigger/FK/ACL을 대조. barrier/pg_blocking_pids/SQLSTATE, 양순서 경쟁·deadlock control·lock/statement timeout·transaction 전체 rollback·Provider 내부 writer를 관측. 네트워크 대기 동안 root/account lock0, saved forms/permits stale effect0 | PGlite/정적 graph로 deadlock-free PASS 금지. 새 정상 graph의40P01, 못 찾은 implicit lock 또는 scope 밖 repair가 필요하면 FAIL/정확한 scope 재리뷰. E1–E9 |

통과 evidence는 subject commit·dependency/image digest·격리 target provenance·S/V/PF/L ID·실제 command/exit·PASS/FAIL/BLOCKED/NOT_RUN·예상/관측 상태·짧은 redacted HTTP/SQLSTATE/lock timeline을 포함한다. reviewer는 실패 기록과 재검증된 수정 SHA를 함께 받는다. 전체 로그나 계정/OTP/URL token을 대신 넘기지 않는다.

### R/F 상태와 상호 참조

| Finding | 현재 결정·문서 | 상태 / 아직 필요한 근거 |
| --- | --- | --- |
| R-01 | 별도 verifier, DB 사전 slot/300초·명시 동의 receipt, atomic DB 소비 — ADR0004 §2 | High/OPEN; DESIGN_SELECTED_FEASIBILITY_PENDING, PF-01 및 새 설계 리뷰 |
| R-02 | live Provider projection+immutable session binding+epoch+DB 목적 permit — ADR0004 §3/Surface 전 행 | High/OPEN; DESIGN_SELECTED_FEASIBILITY_PENDING, PF-02와 전체 경로·직접 RPC/overload 검사 |
| R-03 | 새 전용 private copy+old path/edge closure+server-close permit — ADR0005/runbook | High/OPEN; PROVIDER_FEASIBILITY_BLOCKED, PF-03 |
| R-04 | 분리 credential/issuer와 A–E 복구 정족수 — ADR0004 §4 | High/OPEN; DESIGN_SELECTED_FEASIBILITY_PENDING, PF-05와 실제 운영 신뢰 별도 확인 |
| R-05 | 외부 CAS/한 dispatch/불명 격리/restore admission·폐기 재적용 — ADR0004 §5 | High/OPEN; DESIGN_SELECTED_FEASIBILITY_PENDING, PF-04 |
| R-06 | 현재 잠금 충돌과 새 rank/forward 목록·L01–L11 — Lock Graph | High/OPEN; DESIGN_SELECTED_FEASIBILITY_PENDING, PF-06/02 |
| F-01–F-05 | 기존 Proof/MFA/Recovery/Replay/잠금 위험 이력은 Task와 위 V 표 그대로 | **모두 High/OPEN**. 문서 작성, author V0 또는 일반 CI로 CLOSE 금지 |
| N-01 | Task S-08에 V5 추가. 아래 양방향 참조 대조 | 문서 수정 완료; 정책 의미 불변. 새 독립 Reviewer 확인은 대기 |

N-01 이후의 정확한 mapping은 다음과 같다. S01 표기는 Task의 S-01을 뜻한다.

| S → V | V → S |
| --- | --- |
| S01: V1,V2 | V1: S01,S02 |
| S02: V1,V3 | V2: S01,S08 |
| S03: V3,V9 | V3: S02,S03 |
| S04: V4 | V4: S04,S05,S12 |
| S05: V4,V5 | V5: S05,S06,S08 |
| S06: V5,V6 | V6: S06,S07 |
| S07: V6 | V7: S08,S09 |
| S08: V2,V5,V7 | V8: S10 |
| S09: V7,V10 | V9: S03,S10,S11 |
| S10: V8,V9 | V10: S09,S13 |
| S11: V9,V11 | V11: S11,S13 |
| S12: V4 | V12: S14 |
| S13: V10,V11 | — |
| S14: V12 | — |

### Milestone·증거·Reviewer 인계

1. TD0–TD3: 기준/원격/리뷰 출처/Doc Allowlist 고정, 두 ADR·Surface·Lock Graph·runbook 초안, pinned 설치와 V0. 첫 문서 checkpoint `364a1dfb44e6a5fd746e5bc1abec65d36571d4a7`를 push했다. 이 SHA의 E1–E9 appendix는 아직 미완성이므로 최종 인계 SHA와 구별한다.
2. 현재 문서 완료: 이 appendix와 정확한 파일 존재/신규 구분, S/V 양방향, R별10항목·실제 소스 일치, 과거 기록/44 migration 보호를 author 정적으로 검사한다. 관측 결과만 Evidence에 append한다.
3. GitHub 인계: **[Docs-only Draft PR35](https://github.com/lgm645/aichive/pull/35) 하나**를 생성했고 [Issue32](https://github.com/lgm645/aichive/issues/32) 현재 상태·남은 Gate를 기록하면서 이전 본문을 보존했다. 최종 evidence/checkpoint 포함 commit을 push 후 원격·PR head·해당 HEAD CI를 다시 조회한다. CI 완료 영수증은 PR/Issue에 남겨 자기 SHA를 기록하려고 무한 metadata commit하지 않는다.
4. 새 독립 Reviewer는 main→최종 HEAD diff의 TD1–TD8, 기존 ADR0003/SPEC/Rules/Stage A, PR34의 [전달된 독립 리뷰 receipt](https://github.com/lgm645/aichive/pull/34#issuecomment-6248060530), 새 Evidence와 CI를 받는다. 원문 보고서를 받은 것처럼 표현하지 않는다. 이 작성자의 정적 검토는 독립 리뷰가 아니다.

Reviewer가 먼저 판정할 것은 선택한 신뢰 경계·300초/commit 의미·live Provider 지원·old URL closure·실제 authority/외부 fence·전체 lock order의 충족 가능성이다. PF 통과 여부, `SCOPE_REVIEW_REQUIRED` 파일/아키텍처 해소, 사용자 코드 승인, 실제 구현 행동 리뷰는 각각 따로 기록한다. 독립 설계 리뷰가 문서를 수용해도 미실행 PF 또는 실제 운영 조건을 PASS로 바꾸지 않는다.

**코드 구현 전 Gate:** 정확한 E 파일/forward 번호와 실제 source/catalog diff 재확인; PF 제한 실험 별도 승인·실행·독립 evidence 평가; 두 ADR/전달 topology/Provider 내부 API 접근·credential 분리의 독립 설계 리뷰; 별도 사용자 코드 구현 승인. 해소되지 않은 영역은 계속 차단한다.

**Production 전 Gate:** 실제 두 사람과 다섯 권한씩의 대상 확인, operator/issuer/Recovery Authority/ledger의 실제 소유·독립 보관·회수 책임, clock/backup/restore/ingress 통제, 정확한 Storage/CDN 전체 폐쇄와 D-05 전환, P8 여섯 목적별 기간·폐기 책임, release/schema/검증 receipt 및 실행·배포·grant의 별도 승인. 합성 feasibility PASS나 Draft PR/CI는 이 승인이 아니다.

최종 보고 상태는 `ISSUE32_TECHNICAL_DESIGN_BLOCKED_PENDING_FEASIBILITY`다. 문서 handoff 뒤 STOP하며 구현/Ready/merge/Issue29·32 종료는 하지 않는다.
