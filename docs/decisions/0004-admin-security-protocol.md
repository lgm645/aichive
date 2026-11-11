# ADR 0004 — 관리자 확인·실행·복원 보안 프로토콜

- 기준: `f77815f1777e5afad14dd121a6a9eb075dc366cb`, 2026-10-18 KST.
- 상태: **DESIGN_SELECTED_FEASIBILITY_PENDING**. 설계 선택이며 Accepted/구현 승인/보안 검증 PASS가 아니다.
- 정책: [ADR 0003](0003-contest-admin-security-policy.md)의 P1–P8을 변경하지 않는다.
- 계약: [Task32](../../harness/tasks/32-security-policy-contract.md), [E1–E9와 PF 실험](../exec-plans/32-security-policy-contract.md#기술-설계-해결--현재-실행-계획), [관측 Evidence](../../harness/evidence/32-security-policy-contract.md).
- 관련: [관리자 경로](../security/ISSUE32_ADMIN_SURFACE.md), [잠금 그래프](../security/ISSUE32_LOCK_GRAPH.md), [Storage ADR](0005-verification-proof-delivery.md).

## 1. 결정과 신뢰 경계

R-01에는 **앱과 분리된 Confirmation Verifier + DB confirmation inbox**, R-02에는 **검증된 사용자 JWT + 현재 Provider 상태 + DB binding/epoch + 목적별 일회 permit**, R-04에는 **서로 다른 자격의 명시적 operation ACL**, R-05에는 **DB와 독립된 직렬화 원장 + 한 번만 dispatch + 불명 시 격리**를 선택한다. verifier/ledger/runtime/DB가 하나의 service-role 비밀을 공유하는 설계는 선택하지 않는다. R-06은 별도 잠금 문서의 공통 순서를 사용한다.

현재 저장소에는 이 구성요소가 구현되어 있지 않다. 외부 원장 제품·배포/발급 체계, Provider 내부 상태의 지원 범위와 서명 검증 배포 방식은 PF-01/02/04/05로 확인하기 전 `SCOPE_REVIEW_REQUIRED`다. 아래 인터페이스를 만족하지 못하면 구현을 시작하지 않는다. 새 일반 위임/회수 API는 없다.

신뢰하는 주체는 다음과 같이 분리한다.

1. Supabase Auth는 사용자 인증과 MFA challenge/verify 결과를 제공한다. 실제로 서로 다른 두 사람이라는 확인, AICHIVE Manifest 승인, operation nonce 소비는 제공하지 않는다.
2. Confirmation Verifier는 별도 origin/서버에서 두 사람의 확인 UI와 서버 MFA 호출을 소유한다. 앱 runtime에 키를 주지 않는다. 검증자의 조작은 신뢰 경계 침해이며 TOTP가 이를 방어한다고 주장하지 않는다.
3. Credential Issuer는 사전에 등록된 운영자·권한·키 세대를 발급한다. Recovery Authority는 잃지 않은 실제 독립 신뢰 근거를 검증한다. 같은 사람이 두 역할을 맡더라도 자격과 권한 집합은 분리한다.
4. External Ledger Authority는 설치별 CAS와 dispatch fence의 권위다. 앱 DB 복원과 함께 되돌아가지 않는 별도 장애/백업/관리 경계를 가진다.
5. DB는 현재 계정·capability·restriction·Hold·epoch, 허용된 issuer가 등록한 증거, 일회 소비와 원자적 결과의 권위다. DB owner/superuser 및 전체 인프라 동시 침해까지 방어한다고 주장하지 않는다.
6. App Service Runtime은 사용자 대신 root 결정을 하지 않는다. 전송 worker는 DB가 발급한 한 요청의 descriptor만 사용한다. 일반 앱 세션으로 운영 자격을 발급받을 수 없다.

## 2. R-01 — Manifest와 개별 명시 확인

### 2.1 고정 타입

`ManifestCoreV1`은 다음 필드를 모두 갖는다. 모르는 필드, 중복 JSON key, null/default 생략, 비정규 UUID/시간/문자열, 잘못된 집합 크기를 거부한다. JSON canonicalization은 RFC8785 호환 UTF-8/JCS를 후보로 고정하고 golden vectors로 검증한다. 자유 부동소수 숫자는 금지한다. `digest=SHA256("AICHIVE/MANIFEST/V1\n" || canonical(core))`; digest와 receipt envelope는 core 밖에 둔다.

| 필드 | 제약 / 신뢰 출처 |
| --- | --- |
| schema_version, policy_version, tool_version, operation_kind | 지원 버전과 `BOOTSTRAP` 또는 별도 승인된 `RECOVERY`; tool allowlist |
| environment_id, installation_id, deployment_instance_id, restore_generation | 외부 설치 registry + DB와 일치. caller가 고른 신규 설치로 우회 금지 |
| operation_id, manifest_nonce | registry가 예약한 UUID, CSPRNG 256-bit nonce; 둘 다 유일 |
| founders[2] | 정렬된 서로 다른 account_id/auth_user_id/person_attestation_ref. 사람 확인자료 자체는 포함하지 않음 |
| capabilities[5] | capability_manager, verification_reviewer, notice_source_manager, qna_moderator, account_sanction_manager의 정확한 집합 |
| expected_state[2] | lifecycle/roster/hold/security_epoch, restriction version, 각 capability의 ABSENT 또는 기존 grant_version·provenance. 기존 합법 연결+신규 연결=10 |
| root_version, issuer_generation, disposal_generation | 현재 설치·발급/폐기 세대와 결합; 예상 외 연결/출처 불명은 충돌 |
| issued_at, not_after, confirmation_policy | 신뢰된 발급 시각, 최대 만료, `both-beneficiaries-explicit-v1`; 개인별 최대300초를 연장하지 않음 |
| safety_release_ref | 전체 관리자/Storage guard가 먼저 배치·검증된 승인 release/schema receipt. 임의 `ready=true` 불가 |

`PersonAttestation`은 발급 Authority, 서로 다른 person_ref, account/Auth ID, 확인 방법 코드, 사건·유효성·서명을 가진 별도 제한 기록이다. 실제 신원 확인 절차/보관자는 운영 Gate이고, 합성 FounderA/B는 서로 다른 실제 사람의 증명이 아니다. 두 수혜자 확인은 외부 독립 승인자 두 명의 확인으로 표시하지 않는다.

### 2.2 Provider 결과와 Verifier가 만드는 정보

| Supabase가 제공하는 정보 | AICHIVE가 별도로 만들어야 하는 정보 |
| --- | --- |
| `mfa.challenge({factorId})`의 challenge 식별자와 provider 응답 | challenge→고정 Manifest digest→확인 슬롯의 서버 측 매핑 |
| `mfa.verify({factorId,challengeId,code})`의 성공/오류 및 session 결과 | 전체 명세 표시·명시 승인 행위, CSRF/nonce, 독립 사람 확인 |
| 검증된 JWT의 sub/session_id/aal/amr와 getUser 결과 | 환경·설치·operation·두 대상·다섯 권한·기존 상태 binding |
| 현재 factor 목록과 Provider 상태 | 서명 Receipt, DB slot 시각, 최대300초, 소비·재실행 금지, root 승인 provenance |

서버가 요청마다 새 user-scoped client로 **직접** challenge와 verify를 호출한다. 브라우저가 전달한 성공 JSON, `aal2=true`, JWT decode 결과, OTP 성공 스크린샷은 증거가 아니다. `getUser(token)`으로 사용자/이메일 확인 후 Provider 서명·issuer·audience·exp·nbf와 session_id를 검증하고, verify가 반환한 사용자/세션/사용 factor가 서버의 challenge record와 같은지 확인한다. `amr` 시각은 검증 보조이며 manifest 동의 시각으로 쓰지 않는다. 성공 토큰/OTP/refresh token은 로그·Receipt에 저장하지 않는다.

user_access_token은 TLS 요청의 Authorization header로만 verifier에 전달하고 URL/query/fragment/HTML hidden field/로그에 넣지 않는다. verifier가 받아들이는 origin·CSRF·세션 handoff와 브라우저 credential 보관은 PF-01의 필수 설계 검증이다. 별도 verifier에서 독립 로그인하여 다른 session_id가 생겼다면 기존 앱 세션 확인으로 치환하지 않는다. 같은 세션을 안전하게 결합할 수 없으면 해당 앱 작업 확인 UX는 SCOPE_REVIEW_REQUIRED로 유지한다.

공식 [MFA 개요](https://supabase.com/docs/guides/auth/auth-mfa), [challenge](https://supabase.com/docs/reference/javascript/auth-mfa-challenge), [verify](https://supabase.com/docs/reference/javascript/auth-mfa-verify), [JWT claims](https://supabase.com/docs/guides/auth/jwt-fields)는 API/claim 개념의 근거다. 이 문서만으로 최신 설치의 session/factor binding·재사용 동작을 확인했다고 하지 않는다. 정확한 응답 필드·challenge 만료·SDK session 변경은 PF-01에서 저장소 pin과 실제 Auth 이미지에 대해 확인한다.

### 2.3 인터페이스와 상태 전이

아래는 계약 이름이며 아직 공개 endpoint/RPC가 아니다. 외부 HTTP는 verifier/운영 gateway 전용, private DB 함수는 각 전용 login role만 호출한다. 모든 오류는 비밀/계정 존재/원본 경로가 없는 코드다.

| 호출 / 입력 | 검증 주체·출력·저장 | 전이 / 오류 |
| --- | --- | --- |
| `beginConfirmation(operation_id,digest,user_access_token)` | Verifier가 registry manifest와 검증 사용자 일치 확인. DB `open_confirmation_slot`이 slot_id, DB started_at/deadline, nonce를 발급. private inbox에 저장 | NONE→CHALLENGED. BAD_MANIFEST/IDENTITY_MISMATCH/OPERATION_CLOSED |
| `startChallenge(slot_id,factor_id)` | factor 소유·verified TOTP 확인 후 서버가 Provider challenge; challenge_id를 슬롯에 write-once 결합 | CHALLENGED 유지. FACTOR_INVALID/PROVIDER_UNAVAILABLE. 임의 challenge 가져오기 금지 |
| `confirm(slot_id,nonce,digest,explicit_accept,otp)` | 전체 두 대상·다섯 권한·환경·예상 상태 화면을 같은 verifier origin에서 표시한 뒤 CSRF/Origin과 명시 POST 확인. 같은 user/session에서 서버 verify 실행 | CHALLENGED→PROVIDER_VERIFIED. CONSENT_REQUIRED/NONCE_USED/SESSION_MISMATCH/MFA_FAILED |
| `registerConfirmation(receipt)` | Verifier가 서명 후 별도 `confirmation_writer` DB 연결로 등록. DB는 사전 슬롯, write-once challenge, 사용자·digest·현재 snapshot과 시각을 대조 | PROVIDER_VERIFIED→CONFIRMED. RECEIPT_INVALID/EXPIRED/SECURITY_STATE_CHANGED |
| `sealConfirmationPair(operation_id,digest)` | 두 다른 person/account의 같은 core 확인만 묶음. 외부 dispatch에 pair receipt IDs를 고정 | CONFIRMED→SEALED. QUORUM_MISSING/DIGEST_MISMATCH |
| `applyBootstrap(permit_handle)` | Executor는 inbox를 수정하지 못함. DB가 sealed pair/외부 permit/현재 상태 검증, final10 outcome·audit·receipt·marker·소비 원자 commit | SEALED→CONSUMED 또는 DB 전체 rollback. ALREADY_BOOTSTRAPPED/PRECONDITION_FAILED/EXPIRED |
| `status(operation_id)` | 전용 status role이 최소 상태/receipt hash만 조회. 권한을 재부여하지 않음 | 같은 operation 재요청은 이 호출만. RESULT_UNKNOWN/QUARANTINED |

`ConfirmationReceiptV1` 필드: typ/issuer/kid/credential_generation, audience=`installation+confirmation-import`, receipt_id/slot_id/operation_id/digest/manifest_nonce_hash, environment/install/instance/restore_generation, person_attestation_ref/account_id/auth_user_id/session_id/factor_id/provider_challenge_id, provider_result_hash, explicit_accept=true/consent_nonce_hash, DB started_at/deadline, verifier observed_verified_at, provider_snapshot_hash/security_epoch, issued_at/not_after. `provider_result_hash`는 비밀 포함 JSON의 hash가 아니라 승인된 비밀 없는 필드 projection의 hash다.

서명 후보는 **ES256 JWS**, typ/alg/kid를 고정하며 알고리즘 협상·원격 jku/x5u를 허용하지 않는다. issuer registry의 현재 공개키/세대를 사용한다. 개인키는 별도 verifier keystore, 공개키·권한 registry는 외부 control plane에 둔다. DB inbox에는 서명 원문 또는 목적별 폐기 가능한 별도 receipt 참조와 검증된 typed projection을 둔다. 검증된 서명을 적재하는 import gateway만 `confirmation_writer`를 보유한다. **DB가 ES256을 기본 제공한다고 가정하지 않는다**. PostgreSQL crypto 확장에 의존하지 않는 선택은 gateway에서 서명을 검증하고, 직접 DB TLS principal의 좁은 register 함수가 사전 슬롯과 projection을 검사하는 것이다. Executor/App/service_role은 등록 함수·inbox DML·role membership이 없다. gateway의 키/DB credential 탈취는 별도의 verifier 침해로 처리한다.

### 2.4 300초·잠금·실패

- DB 슬롯은 **Provider challenge 이전** `clock_timestamp()`에 시작한다. `deadline=min(DB_started_at+300s,manifest.not_after,확인 가능한 provider challenge 만료)`. 검증 성공 뒤300초보다 더 보수적인 구간이다. 외부 입력 시각/refresh된 JWT iat로 시작점을 늦추지 않는다.
- 유효 조건은 `DB_now < deadline`; 정확히300초이면 거부. 두 확인 모두 각 deadline 이전이어야 한다. 두 번째 사람을 기다리다 첫 확인이 만료되면 새 pair/확인을 만든다.
- 모든 잠금 획득 후, 첫 grant 직전, 마지막 deferred validation에서 실제 clock을 다시 확인한다. `now()`의 transaction 시작시각만 쓰지 않는다. gateway가 단일 짧은 autocommit transaction을 소유하고 임의 BEGIN/2PC/사용자 대기를 금지한다. fsync/commit acknowledgement까지의 벽시계 상한은 PF-01의 실제 테스트와 시간원 가용성 조건이다. 검증 완료 시각과 durable commit 시각을 따로 기록한다.
- DB와 verifier/ledger 시간원은 동기화·offset health를 사용한다. 보수적인 clock uncertainty를 deadline에서 차감하며 구체 bound는 PF-01 결과/운영 승인 전 미확정이다. clock rollback/health 불명은 발급·apply 금지다. 유효시간을 늘리는 허용오차는 없다. 단일 시스템 clock 조작에 견딘다고 과장하지 않는다.
- Nonce는 DB random slot+external manifest nonce, receipt_id/slot/challenge의 unique 제약과 상태 CAS로 한 번만 등록한다. 재사용·위조·교차 세션/대상/환경/digest는 grant 전에 거부한다.
- Provider verify 성공 후 등록 실패면 MFA 자체를 rollback하지 않는다. 슬롯을 FAILED/결과 불명으로 격리하고 새 challenge/명시 동의가 필요하다. 발급 전 crash에서 받은 OTP를 다시 써 자동 복구하지 않는다.
- DB 소비는 grant와 같은 transaction이다. rollback하면 DB 소비도 rollback되지만 **외부 dispatch fence는 이미 소모되어 재apply할 수 없다**. §5의 조정으로 미commit을 증명한 뒤에만 새 operation/확인을 준비한다. 동일 ID 재요청은 결과 조회만 한다.

## 3. R-02 — 현재 인증 상태와 모든 관리자 경로

### 3.1 공통 guard 계약

`AdminAuthorizationV1`은 클라이언트 권한 토큰이 아니다. 입력은 검증된 user JWT/session_id, 명시 capability, operation, resource_key 및 예상 resource/grant/restriction/security_epoch/binding_version이다. DB가 현재 상태를 계산하고 `AUTHORIZED` 또는 안전한 거부 코드만 반환한다. typed DB-internal context를 다른 사용자·RPC로 재사용하지 않는다. 정확한 경로와 실패 동작은 [Surface inventory](../security/ISSUE32_ADMIN_SURFACE.md)를 따른다.

일반 PostgREST는 Auth가 검증한 JWT의 sub/session_id를 DB `auth.uid()`/claims에서 읽는다. DB는 issuer의 신뢰된 entry point 밖에서 caller가 `set_config`로 claim을 세팅할 수 있는 login을 사용자에게 주지 않는다. 직접 RPC도 동일 guard를 지나며 Next 미들웨어·UI 숨김은 인가 경계가 아니다.

`admin_session_bindings`: `(installation,restore_generation,account_id,session_id,binding_id)` unique; factor_id, enrollment fingerprint, provider security fingerprint, security_epoch, binding_version, confirmed_operation_ref, revoked_at. 읽기 guard는 binding을 생성/갱신하지 않는다. 같은 session을 새 epoch에 자동 재결합하지 않는다. Hold 해제/Recovery에는 새 세션 ID와 새 MFA 확인이 필수다. 일반 MFA 재확인은 이미 현재인 binding을 제한적으로 갱신할 수 있지만 revoked binding은 불가하다.

**선택한 현재성 경계는 같은 DB transaction의 Provider 상태 read/lock adapter다.** async webhook만으로 즉시 무효화를 구현하지 않는다. 제안 projection은 `auth.users(id,email_confirmed_at,updated_at,banned_until)`, `auth.sessions(id,user_id,aal,factor_id,not_after,created_at,refreshed_at)`, `auth.mfa_factors(id,user_id,factor_type,status,created_at,updated_at)`, 필요한 `auth.mfa_amr_claims(session_id,authentication_method,updated_at)`다. 비밀번호 hash, factor secret, refresh token은 읽지 않는다. 사용자 updated_at의 불필요한 변경도 보수적으로 재확인을 요구할 수 있으며 자동 완화하지 않는다.

이 목록은 [Provider session 모델](https://github.com/supabase/auth/blob/master/internal/models/sessions.go), [MFA schema](https://github.com/supabase/auth/blob/master/migrations/20221003041349_add_mfa_schema.up.sql)의 정적 참고에 근거한 **후보 projection**이다. `master`는 이 프로젝트 배포 버전 증거가 아니다. Auth 내부 schema는 지원·ACL·설정·동시성 PF-02를 통과해야 하며 미확인 필드는 임의 구현하지 않는다. 계정 reset의 모든 의미가 updated_at 하나로 검출된다고 주장하지 않는다.

PF-02에서 live row 잠금과 삭제/reset의 직렬화, not_after/inactivity/timebox/provider ban, AAL/factor/AMR 의미, 직접 API·admin API의 모든 reset fingerprint를 입증해야 한다. Provider가 별도 DB거나 projection/잠금을 지원하지 않거나 reset의 흔적을 누락하면 **PROVIDER_FEASIBILITY_BLOCKED**. 매 요청 `getUser/listFactors`만 추가해 DB effect까지의 TOCTOU가 해결됐다고 하지 않는다. 대안인 모든 인증 변경의 외부 gateway 강제는 직접 Supabase API를 실제 차단할 수 있는 별도 아키텍처 승인이 있어야 검토한다.

fingerprint는 선택 factor 한 행뿐 아니라 정렬된 현재 factor 집합·종류·상태·enrollment 세대와 검증에 필요한 session 정책을 포함한다. 기존 factor row의 SHARE lock만으로 새 factor INSERT phantom을 막을 수 없다. 모든 Provider writer가 같은 parent lock/fence를 먼저 취득한다는 실제 근거 또는 동등한 직렬화 보장이 필요하다. 추가/삭제 후 원상복귀, 관리 API reset, 설정 변경의 흔적을 놓치면 PF-02 FAIL이다. 임의 auth trigger 설치나 serializable 격리라는 이름만으로 그 보장을 대체하지 않는다.

### 3.2 Service-on-behalf permit

`create_admin_request_permit(resource,operation,expected_versions)`는 **검증된 사용자 JWT의 DB 세션**에서 공통 guard를 수행한다. 반환은 추측 불가능한 handle이며 권한 데이터는 private DB 행에 있다. 저장 필드: permit_id/nonce_hash, install/instance/restore_generation, account/Auth/session/binding/factor/epoch, capability/grant_version/restriction_version, resource kind/id/revision/visibility/version, operation/http_method, request_id, authorized_worker_class, issued_at/deadline, state, claimed_worker/claimed_at/finished_at. 특정 proof read 또는 moderator image read 등 정확히 한 목적이다. read permit을 mutation/root/다른 객체에 쓸 수 없다.

App Runtime은 user JWT로 발급 요청 후 handle만 service worker에 전달한다. `claim_delivery(permit_handle,worker_identity)`는 전용 worker credential로 호출하고 DB 행을 잠가 현재 guard/resource/version을 재확인한 뒤 ISSUED→CLAIMED를 원자적으로 전이한다. caller user_id/MFA flag/현재 epoch 입력으로 권한을 만들지 않는다. descriptor의 path/MIME/size/hash는 서버에만 반환한다. 같은 handle의 두 번째 worker claim은 거부한다. app service_role의 옛 `p_auth_user_id` 경로는 제거/EXECUTE revoke한다. public Q&A는 별도의 비관리 permit이며 moderator fallback 금지다.

예정 request permit 발급 기한은 **최대30초**, 명시 변경작업 재확인은 **최대300초/정확한 operation digest**다. 이는 개인정보 보존기간이 아니며 PF에서 엄격한 경계를 확인할 기술 후보값이다. 전달이 시작된 뒤 permit의 단순 시간 만료는 drain/해제 근거가 아니다. 모든 RPC mutation은 저장된 폼의 epoch/binding/grant/restriction/resource 버전과 별도 작업 승인 digest를 함께 검사한다. handler가 현재 토큰으로 바꿔 끼우지 않는다.

업무 변경용 `AdminActionManifestV1`은 Bootstrap core와 다른 타입이다. install/instance/restore_generation, action_id/nonce, 검증된 actor/account/session/binding/epoch, 정확한 한 capability/RPC signature, resource ID와 기존 버전, 모든 변경 인자의 canonical digest, grant/restriction 버전, DB slot/deadline을 고정한다. 같은 verifier의 `beginActionConfirmation`→서버 challenge/verify+명시 POST→제한 inbox 등록으로 `ActionConfirmationReceiptV1`을 발급한다. 이 확인은 **해당 업무 actor 한 명**의 재확인이며 Bootstrap의 두 사람 정족수 또는 root 승인으로 사용할 수 없다. 최종 RPC는 저장된 인자에서 digest를 다시 계산하고 이 receipt를 업무 효과·성공 audit와 같은 transaction에서 한 번 소비한다. 잘못된 타입/audience·session·인자/기한이면 업무 변경0이다. 사용자에게 OTP를 반복 제출시키거나 verifier origin 간 세션을 임의 교체하는 구현은 PF-01/E2·E6 검증 없이 허용하지 않는다.

### 3.3 무효화와 실패

| 사건 | 새 인가 / 기존 상태의 처리 |
| --- | --- |
| Factor 제거/재등록 | 기존 factor ID 또는 fingerprint 불일치이면 deny. 새 factor에 기존 binding 재연결 금지. 새 확인/보안 상태 갱신 필요 |
| Reset/비밀번호 복구/Provider ban/session 삭제 | live projection 불일치·recovery AMR·session 부재이면 deny. 인증 변경 기록을 놓쳐도 매 호출 live 검사; 누락 가능한 변경이면 PF-02 FAIL |
| refresh 지연/오래된 aal2 JWT | JWT만으로 허용하지 않음. current session/factor/binding/epoch 불일치 거부. refresh가 binding epoch를 높이지 않음 |
| Hold | root/account 상태 deny+epoch 회전을 먼저 commit. 새 reads/mutations/permits 차단. 전송 미종료는 CLOSING으로 표시 |
| restriction 해제·grant regrant | 기존 sanction/grant 버전이 달라 saved form/permit 거부. Hold 해제가 restriction을 해제하지 않음 |
| Recovery/Hold 해제 | 새로운 사건·manifest·authority/quorum·새 session/factor binding·epoch; 옛 binding/permit/form 영구 거부, stored grant의 자동 재활성화 금지 |
| 이벤트 누락/Provider 장애/원장·restore fence 불명 | 새 관리자 인가 deny/503. 일반 사용자의 자기 권리와 emergency deny를 독립적으로 유지 |

거부 코드는 AUTH_REQUIRED/MFA_REQUIRED/SESSION_REVOKED/FACTOR_CHANGED/EPOCH_STALE/HELD/RESTRICTED/WITHDRAWN/RESOURCE_STALE/PERMIT_USED/GENERATION_MISMATCH/PROVIDER_UNAVAILABLE이다. 외부 오류 응답은 정보가 덜 드러나는 401/403/404/409/503으로 축약하고 상세 코드도 원본/비밀 없이 제한 감사에만 남긴다. 권한 실패 transaction을 잡아서 성공 audit를 commit하지 않는다.

## 4. R-04 — Actor × Operation × Resource × Credential

모든 credential에는 issuer/kid/subject_class/subject_ref, install/env, allowed_operations, exact resource scope, audience, generation, not_before/not_after, key thumbprint가 있다. 짧은 실행 자격은 특정 operation/digest에 제한한다. 일반 앱 capability 행은 발급 근거가 아니다.

| Actor | Operation | Resource | Credential/검증 주체 | 금지 |
| --- | --- | --- | --- | --- |
| 일반 앱 사용자 | 기존 본인/공개 기능 | 자기 계정·공개 자료 | Supabase user JWT + 기존 RLS/RPC | 관리자 permit/root 호출 |
| 공동 최고 관리자 | 개별 기능·작업별 확인 | 해당 capability의 구체 대상 | user JWT+AAL2+binding+DB guard; 운영 작업은 별도 자격 | ID 우회, 암묵 capability, self-grant |
| Bootstrap Verifier | open/challenge/verify/register confirmation | 등록된 operation의 두 대상 중 현재 본인 슬롯 | 별도 signing key + confirmation_writer DB TLS principal; Auth verify | grant/Hold clear/ledger dispatch/임의 대상 열거 |
| Bootstrap Executor | prepare/status/request-dispatch | 한 설치·operation/digest | issuer의 operation-bound execution credential; gateway 확인. DB apply 자격은 gateway에만 존재 | inbox 작성, 직접 DB apply/SQL, 반복 bootstrap |
| Emergency Deny Operator | deny/deny-status | 현재 founder roster의 지정 상대/침해 대상 | 각 창립자의 독립 strong credential + 현재 issuer registry | grant, release, reset, audit 삭제. 마지막 관리자 차단은 허용 |
| Recovery Executor | status/apply-recovery | 승인 incident/manifest/대상 | 신규 operation-bound recovery credential + quorum receipts | withdrawn/restriction 해제, roster 자동 대체 |
| Credential Issuer / Recovery Authority | 자격 발급·폐기, 독립 신뢰 재확인 | 등록된 사람/작업/설치 | 앱 밖의 실제 소유권·보관 자격, issuer registry 서명 | 앱 최고 권한만으로 발급, self-declaration |
| DB 제한 실행 Role | 정해진 wrapper EXECUTE | 전용 schema의 bounded operation | DB TLS login → NOINHERIT 권한 역할; DB ACL | service_role membership, owner/superuser/BYPASSRLS/CREATEROLE |
| App Service Runtime | 기존 최소 cleanup·새 permit claim/delivery | DB descriptor/작업 lease만 | 분리 worker credential; user assertion은 DB permit | 운영 키·inbox 등록·root EXECUTE·운영 role 상속 |

구체 DB 후보 역할은 `admin_confirmation_writer`, `admin_ledger_importer`, `admin_bootstrap_executor`, `admin_deny_executor`, `admin_recovery_executor`, `admin_delivery_worker`, `admin_security_status_reader`다. 로그인 자격은 gateway별로 따로 발급하며 NOINHERIT만으로 충분하다고 하지 않는다. `pg_auth_members`의 membership/SET 옵션을 검사하고 app/authenticator/service_role에 membership 자체를 주지 않는다. private function owner는 NOLOGIN 비운영 계정이며 최소 테이블 ACL만 가진다. SECURITY DEFINER는 빈 search_path/완전 수식 이름, 입력 한도, 공개 EXECUTE·default privileges revoke, 고정 반환 DTO를 요구한다. anon/authenticated/service_role은 root/inbox/ledger 함수와 직접 DML/TRUNCATE/시퀀스/임의 SET ROLE 모두 거부되어야 한다.

발급은 검증된 identity/operation registry와 외부 receipt에 기록한다. 회전은 새 kid/generation 등록→기존 미소비 작업 격리→구 자격 폐기→구 키 거부 확인 순서다. 만료 자격으로 status 조회만 자동 허용하지도 않는다. 별도 읽기 자격을 요구한다. compromised signer의 기존 receipt는 현재 registry/issuer generation에서 거부하고, 그 서명으로 이미 실행된 결과는 incident/격리 대상이지 자동 rollback/grant 대상이 아니다. private key·원본 신원은 GitHub에 올리지 않는다.

### 복구 사건별 계약

| 사건 | 필요한 실제 신뢰 / 처리 | 근거 부족 시 |
| --- | --- | --- |
| A 한 앱 계정 상실 | 대상 새 신원 + 다른 적격 창립자의 독립 운영 확인; 대상 새 MFA/session으로 해당 계정만 회복. app 상실 세션은 승인에 쓰지 않음 | STOP, deny 유지 |
| B 두 앱 계정/MFA 상실 | 남은 양측 독립 운영 자격/예비 수단, 각 신원 재확인과 공동 incident. 앱 로그인 없어도 Authority 접촉 가능해야 함 | 둘 중 하나 불참/자격 무효이면 STOP |
| C 앱+기존 Operator 상실 | 실제 남은 프로젝트/인프라 소유권·독립 보관 credential을 Authority가 확인하여 새로운 제한 실행 자격 발급. 두 적격 창립자 확인은 유지 | 그런 Authority/근거가 실제 없으면 복구 불가. 자동 단독 승인 없음 |
| D 마지막 관리자 탈퇴 | 본인 탈퇴 즉시 lifecycle/epoch/roster/cleanup 원자 처리; RECOVERY_NEEDED. 탈퇴자를 승인자로 재사용하지 않음 | 현재 P6 정족수 불가이면 STOP. 새로운 roster/신뢰 재설정은 별도 정책/승인 |
| E 운영 credential 침해 | issuer가 해당 credential generation을 먼저 폐기·외부 ingress 차단; 관련 grant 작업 격리. 남은 독립 Authority와 두 사람 확인으로만 새 자격 | issuer 자체까지 침해·근거 부재면 설치 SEALED/QUARANTINED |

한 명의 정상 임시 운영은 Recovery 정족수를 한 명으로 낮추지 않는다. Emergency deny 자격까지 침해된 경우 다른 정상 deny credential/인프라 소유권에 의한 실행 경로 차단을 사용한다. 앱 Hold만으로 독립 deny 자격이 자동 폐기되지는 않는다.

합성 테스트 Authority는 테스트가 생성한 키/identity registry로 프로토콜을 검사할 뿐 실제 운영 발급자·보관자·실제 소유권의 존재를 증명하지 않는다. Production 전에 책임자, 두 사람의 독립 보관·기기 상실 복구 수단, issuer/ledger 호스팅과 폐기 권한, 접근 가능성 rehearsal을 비공개 운영 기록으로 확인해야 한다.

## 5. R-05 — 외부 원장·일회 dispatch·DB commit

### 5.1 외부 데이터와 서명

외부 저장소는 앱 DB와 다른 복원 단위에서 linearizable compare-and-set를 제공해야 한다. 제품/인프라는 아직 미선정이다. 단순 파일/GitHub 댓글/같은 DB 테이블/DB와 같이 복원되는 object backup은 원장이 아니다. CAS durability·인증·recovery/clone admission을 PF-04에서 검사하기 전 운영 선택으로 확정하지 않는다.

영구 anti-replay 최소 record: random installation_id, bootstrap_attempted/ever_committed boolean, root generation, deployment instance fence, monotonic operation sequence, terminal or quarantined state, opaque random receipt handle. 계정 ID/person_ref/manifest digest/subject-bearing result hash는 이 영구 record에 넣지 않는다. 그런 digest도 연결 가능하면 개인정보다. operation details/manifest/approval은 별도 암호화 목적 저장소와 승인된 폐기 정책을 사용한다.

`LedgerPermitV1`: typ/issuer/kid/issuer_generation/audience, install/env/instance/restore_generation, operation_id/kind/sequence/digest, pair_receipt_ids, expected_root_version, dispatch_nonce, permit_id, issued_at/not_after, disposal_generation. 외부 Ledger Authority가 ES256 서명한다. ledger import gateway가 pinned issuer/generation과 signature를 검증하고 `admin_ledger_importer`로 DB private inbox에 한 번 등록한다. Executor/App은 import 불가. root apply는 arbitrary JSON/boolean을 허가로 받지 않고 이미 등록된 permit handle만 받는다. connection role과 typed fields까지 검사한다.

사전 등록 permit은 PREPARED이며 그것만으로 apply할 수 없다. 외부 CAS의 DISPATCHED 전이 성공 뒤에만 Authority가 `DispatchCertificateV1(permit_id,permit_digest,dispatch_nonce,operation_sequence,instance,restore_generation,dispatcher_identity,issuer_generation,not_after)`를 서명한다. importer가 같은 issuer/operation/permit과 대조해 이를 등록하고, DB apply는 현재 certificate까지 요구한다. 일반 CLI Executor에는 DB login/dispatch key를 주지 않는다. 신뢰된 dispatch gateway가 외부 fence를 먼저 소비한 작업당 정확히 한 DB 호출을 수행하고, 재시작/응답 유실에는 status만 제공한다. gateway/그 DB login 자체의 침해는 이 at-most-once 전제의 침해이므로 해당 credential 폐기·설치 격리 대상이며 별도 PF-05 검증과 운영 보호가 필요하다.

### 5.2 순서와 비원자성

| 단계 / 상태 | 입력→출력 | 실패 시 |
| --- | --- | --- |
| RESERVE / RESERVED | 설치·세대·manifest digest·현재 root의 CAS. 기존 동일 operation은 status만, 다른 digest 충돌 | 원장 불통/occupied/ever_committed면 새 grant 금지 |
| CONFIRM / CONFIRMED | §2의 두 receipt 고정. stale/expired/quorum 부족 거부 | 예약을 시간만으로 풀지 않음 |
| ISSUE / PERMIT_ISSUED | Authority가 operation-bound permit 발급, importer가 DB inbox 등록 | 발급/등록 불명은 RESULT_UNKNOWN; 새 permit 자동 발급 금지 |
| CONSUME / DISPATCHED | 외부 CAS로 permit을 한 번 소비→DispatchCertificate 등록→gateway의 정확히 한 DB apply 호출. dispatch_nonce/instance fence 고정 | gateway crash도 consumed 유지; 재dispatch 금지 |
| DB APPLY / DB_COMMITTED | root lock→현재 generation/receipt/시간/양측 상태→신규 grant+10 outcome audit+pair/permit consume+batch receipt+bootstrap marker를 한 transaction | 부분 commit 금지. known rollback도 외부 소비를 되돌리지 않음 |
| FINALIZE / FINALIZED | DB의 최소 result/operation/digest/sequence/commit receipt를 전용 status reader로 읽어 외부 permit과 대조, CAS finalization | DB 성공을 실패로 덮지 않음. 외부 failure면 RESULT_UNKNOWN/QUARANTINED |
| ACTIVATE / ACTIVE | 일치하는 external finalization certificate를 importer가 등록하고 DB가 같은 결과/현재 상태를 재검사. 새 binding만 활성화 | 경계 불명 동안 ROOT_PENDING_FINALIZATION으로 모든 관리자 grant 효력 닫힘 |
| STATUS | 양측 상태·일치 여부의 최소 DTO | 같은 operation 재요청에 apply/grant 부작용 없음 |

외부 consume와 DB consume는 원자적이지 않다. 전자는 at-most-once dispatch fence, 후자는 DB 효과와 같은 transaction의 marker다. 그 사이 failure는 가용성을 잃고 보수적으로 멈춘다. 자동 예약 만료·lease takeover·새 operation ID로 bootstrap 우회는 없다. 처음 grant commit 뒤에도 finalization 이전에는 기존 네 업무가 열리지 않도록 공통 root guard를 **grant 이전에 배치**한다. deny는 finalization/원장 장애와 무관하게 로컬 DB에 즉시 commit 가능하며, 서명된 deny 사건/outbox를 나중에 원장에 동기화한다. deny가 끝나기 전에 권한을 다시 여는 경로는 없다.

DB receipt는 operation/install/generation/sequence/digest, CREATED/ALREADY_PRESENT 10개 결과, 이전/새 버전, confirmation/permit 소비 참조와 result_digest를 갖는 immutable record다. 서명은 외부 finalizer가 전용 DB identity로 읽어 대조한 뒤 발행한다. DB caller가 제출한 result JSON이나 CLI exit0은 commit 증명이 아니다. 개인 필드는 목적별 상세 기록으로 분리한다.

### 5.3 Crash/replay 조정표

| 관측 | 허용하는 조정 / 금지 |
| --- | --- |
| reserve 전 crash | effect 없음 확인 후 새 준비 가능. 설치 registry 부재는 bootstrap 허가 아님 |
| reserve/permit 후 dispatch 전 crash | 상태 조회·증거 대조만. 자동 새 permit/operation 금지 |
| dispatch 후 DB 시작 전 또는 commit 전 crash | RESULT_UNKNOWN. 살아 있는 접속/준비 transaction이 없고 old dispatch를 DB/ingress에서 fence한 사실을 증명하기 전 rollback 확정 금지 |
| commit 성공 후 응답 유실 | 같은 operation receipt를 읽어 외부 finalize만 수행. grant 재실행 금지 |
| DB commit 후 external finalize 실패 | root PENDING/QUARANTINED, 모든 새 grant/관리 인가 차단. 재시도는 동일 결과 finalize뿐 |
| DB receipt 부재/유실·digest 불일치 | 부분 자료로 성공/미실행을 추정하지 않음. QUARANTINED, 외부 ever_committed/attempt fence 보존 |
| 같은 ID 동일 payload replay | status만; 이미 완료된 결과를 반환해도 apply 함수 재실행 없음 |
| 같은 ID 다른 digest 또는 새 ID로 재bootstrap | OPERATION_CONFLICT/ALREADY_BOOTSTRAPPED. grant가 나중에 없어졌어도 재허용하지 않음 |
| known rollback 후 새 시도 | 독립 reconciliation이 root lock을 잡아 old dispatch/instance를 영구 무효화하고 외부 상태와 대조. 두 확인을 새로 받는 새 사건만. commit 가능성이 남으면 STOP |

미실행 증명의 최소 조건은 원장의 dispatch 상태, 동일 DB instance의 operation/receipt/commit marker 확인, 해당 connection 종료와 prepared transaction 부재, DB에서 old nonce/instance fence의 지속적 거부 확인이다. DB에 먼저 fence를 설치하는 짧은 transaction이 old apply와 같은 root lock으로 직렬화되어야 한다. DB가 접근 불가하거나 복원 이력이 불명하면 이 증명을 만들 수 없다. 삭제된 기록을 재생성해 성공으로 조정하지 않는다.

### 5.4 Restore/clone admission과 개인정보

DB 내부 값만으로 자기 자신이 오래된 backup임을 발견할 수 있다는 가정을 **배제**한다. restore/clone은 외부 운영 control plane이 모든 관리자 ingress/운영 DB credential/Storage delivery를 먼저 봉쇄한 상태에서만 허용한다. 복원 DB는 자동 ACTIVE 금지; 외부 registry의 최신 generation, ever_committed, disposal watermark와 비교하고 새 instance identity를 발급한다. 이 instance key는 DB backup 안에 없고 clone에 복사되지 않는다. 직접 PostgREST/DB/Storage의 우회 ingress도 같은 배포 admission으로 닫아야 한다. hosted Supabase에서 이를 보장할 수 있는지는 PF-04의 필수 항목이며 **미입증 시 운영 BLOCKED**다.

검증된 동일 결과 복원이면 새 generation/instance를 DB와 외부 registry에 일치시키고 모든 old bindings/permits/receipts를 폐기한 뒤 별도 복구 승인을 받는다. 완료 전 backup/marker가 빠진 DB도 external ever_committed를 근거로 재bootstrap하지 않는다. clone은 원설치 ID를 그대로 가진 격리 복사본일 뿐 새로운 설치 허가가 아니다. 두 사본 동시 활성화는 금지한다. root grant 실행에는 매 dispatch 외부 CAS가 필요하고 오프라인 캐시 permit으로 대체하지 않는다.

개인정보 폐기는 별도 `disposal_generation`과 purpose-scoped 삭제 대상/암호키 폐기 상태로 관리한다. 이 registry도 앱 DB와 함께 rollback하지 않는다. restore는 네트워크 격리 상태에서 폐기 tombstone/키 부재를 먼저 적용하고, verification 원본/개인 식별 연결/사유/승인 기록과 backup 복사본까지 재노출 검사를 거친 뒤에만 읽기를 연다. 삭제 목록 자체가 개인과 연결되면 별도 목적/기간/접근 정책 대상이다. 개인정보가 남은 오래된 backup의 수명보다 tombstone을 먼저 없애지 않는다. 삭제 증거가 사라졌다면 안전한 삭제를 입증할 수 없으므로 해당 복원은 열지 않는다.

P8 여섯 목적별 기간 숫자는 여전히 **미승인**이다. 영구 anti-replay fence의 최소 설치 상태와 개인정보 상세 감사의 수명을 분리하고, 기존 D-05 기한은 연장하지 않는다. synthetic purge는 구조 테스트일 뿐 실제 보존 정책의 승인으로 기록하지 않는다.

## 6. Finding별 검증·인계 계약

각 행은 위 I/O·ACL·상태 표와 함께 읽는다. 구현 파일의 정확한 후보는 ExecPlan E 표에 있고 현재 생성하지 않는다. R-03/R-06의 별도 문서는 동일한 열의 계약을 제공한다.

| Finding / 결정 | 정상·거부·공격 assertion | 최소 범위 | Reviewer가 받아야 할 실제 증거 | Production 별도 조건 |
| --- | --- | --- | --- | --- |
| R-01 / 별도 verifier+DB slot; PF-01 pending | 같은 core의 두 명시 확인만 성공; TOTP만/다른 user/session/factor/digest/nonce/300초 경계/lock 만료 거부. Provider 성공+DB 실패 후 재사용 불가 | E1/E2/E6/E8/E9 | 실제 MFA API request shape와 redacted receipt, signed-field tamper, DB timing/commit·rollback, 두 대상/10 outcome. V1–V3 | 두 실제 사람·신뢰 verifier/issuer/clock·키 보관/회전 |
| R-02 / live DB provider snapshot+binding+permit; PF-02 pending | 모든 Surface 행 fresh success/old JWT·factor delete/reset·event drop·Hold·epoch/교차 resource 실패; service user_id 위조/permit replay 실패 | E1–E7/E9 | 실제 RPC/HTTP·overload/ACL catalog, native saved form와 raw RPC, event 차단·동시 Auth mutation, Stage A 회귀. V2/V4/V5 | 정확한 Auth 버전/설정·내부 schema 접근 지원, 업데이트 시 재검증 |
| R-04 / 분리 operation credential; PF-05 pending | A/B/C 성공은 독립 근거+정족수 때만; D/E·trust-loss에서 STOP. role inheritance/issuer swap/구 generation 부정 사례 | E1/E8/E9 | role/EXECUTE/DML/SET ROLE 검사, 앱·운영 자격 동시 상실 rehearsal, 합성 issuer와 실제 책임의 구별. V4/V8 | 실제 Authority·발급/보관/회수 책임자와 잔여 신뢰의 존재 |
| R-05 / external CAS+one dispatch+quarantine; PF-04 pending | 모든 crash 위치에서 0 또는 한 commit, unknown에 새 grant0; 두 restore/clone·receipt 유실·폐기 후 재노출0 | E1/E8/E9 | 외부/DB 상태 동시 관측, crash barriers, commit receipt, restore 격리/old permit 거부/삭제 재적용. V3/V9/V11 | 독립 원장·비복원 instance fence/backup 절차·P8 기간과 폐기 책임 |

서명·nonce·receipt 스키마의 정적 일관성은 이번 문서 자체 점검 대상이다. 실제 서명/시간/Provider/DB/HTTP/Recovery 동작은 전부 NOT_RUN이며 독립 Reviewer가 새 SHA를 검토해야 한다. 기존 R High/OPEN과 F-01–F-05 High/OPEN을 작성자가 닫지 않는다.
