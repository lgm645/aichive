# Issue32 — 관리자 경로와 권한 전달 전수 계약

정적 기준 `f77815f1777e5afad14dd121a6a9eb075dc366cb`, migrations001–044. **R-02 High/OPEN; DESIGN_SELECTED_FEASIBILITY_PENDING**. 파일/함수의 존재는 현재 코드 관측이고 아래 새 guard/permit은 미구현 선택이다. [ADR0004 §3](../decisions/0004-admin-security-protocol.md#3-r-02--현재-인증-상태와-모든-관리자-경로), [Storage ADR](../decisions/0005-verification-proof-delivery.md), [E1–E9/PF](../exec-plans/32-security-policy-contract.md#기술-설계-해결--현재-실행-계획)을 함께 적용한다.

## 공통 판정 표기

- **U**: 요청별 user-scoped Supabase client, `getUser`/email 확인과 PostgREST 검증 JWT의 `auth.uid()/session_id`. `src/app/auth/context.ts`, `src/platform/auth/server.ts`, `src/auth/account.ts`가 현재 경계다. cookie decode나 caller UUID는 권위가 아니다.
- **G**: 새 공통 guard. 현재 Provider user/session/TOTP factor + DB binding/security_epoch + root/restore/instance fence + active lifecycle + unrestricted + clear Hold + 필요한 한 capability. **현재 구현에는 MFA/Hold/security_epoch가 없다**. 모든 관리자 행에 G를 추가하고 기존 grant/sanction/resource 버전도 유지한다.
- **M**: native form의 원래 expected grant/restriction/resource/visibility/hide-action 값에 saved binding_id/binding_version/security_epoch와 operation digest 승인을 추가한다. 누락/중복/위조/다른 세션·resource/old epoch면 거부. POST가 새 값을 읽어 대체하지 않는다.
- **P**: U+G가 DB에서 발급한 목적·대상·session·generation 제한 일회 request permit, 이후 별도 worker claim. service_role은 caller user_id/MFA flag를 대신 승인하지 못한다.
- **D**: 사유/객체 경로를 숨긴 deny; manager access boolean은 false/management DTO 부재, 필수 manager endpoint는401/403/404/503. mutations는 grant/업무 상태/성공 audit 변경0, conflict는 재확인 안내. 실제 SQLSTATE와 HTTP mapping은 기존 기능 오류 계약을 보존하면서 시험한다.

## 실제 HTTP/UI → 서비스 → RPC

각 행의 G는 그 행의 capability만 검사한다. capability_manager는 네 업무를 포함하지 않는다. query/page/resource parameter는 인가 증거가 아니며 DB가 relation/target/version을 재확인한다.

| ID / 실제 진입 파일 | 현재 서비스·RPC / Actor | capability / 결합 대상 | 선택 인터페이스·거부 |
| --- | --- | --- | --- |
| A01 `src/app/account/verification/reviewer/layout.tsx`, `src/app/account/verification/reviewer/page.tsx`, `src/app/account/verification/reviewer/[id]/page.tsx` | `src/auth/verification.ts`: requireReviewer/reviewerApplications → has_verification_reviewer()/reviewer_verifications(uuid); U | verification_reviewer; queue 또는 application ID와 review resource version | U+G; bounded queue/단일 상세. management에 M snapshot. held는 private DTO0 |
| A02 `src/app/account/verification/actions/route.ts`의 decide/revoke 분기 | decideApplication/revokeVerification → decide_verification/revoke_verification; U | verification_reviewer; application/subject/state/event version, decision/reason/cohort | U+G+M+operation approval; 일반 신청/upload/cancel 분기는 기존 본인 권리 |
| A03 `src/app/account/verification/proof/[id]/route.ts` | reviewerProof→authorize_verification_proof→proofSigner; U 후 service signer | verification_reviewer; pending application/proof/subject/deadline | U+G→P→private delivery. 302/signed URL 제거 후보, old URL은 ADR0005. D 및 bytes0 |
| A04 reviewer 상세의 MIME 조회 | reviewerProofType→authorize_verification_proof; U | verification_reviewer; application/proof metadata | 별도 최소 MIME DTO, G. 브라우저/직접 RPC에 physical path 반환 금지; audit 의미 명시 |
| A05 `src/app/account/verification/page.tsx`의 reviewer link | has_verification_reviewer(); U | verification_reviewer; 본인 access hint | G 실패면 reviewer=false; 일반 신청/history는 그대로. link 자체로 승인하지 않음 |
| A06 `src/app/notices/manage/page.tsx` | `src/notices/requests.ts` noticeAccess/sourceRequests, `src/notices/management.ts` getDefaults → my_notice_access/list_notice_source_requests/get_notice_default_sources; U | notice_source_manager; bounded requests/defaults | U+G. 관리 DTO와 M, source request의 개인 notes은 manager branch에만 |
| A07 `src/app/notices/manage/catalog/route.ts`, `src/notices/default-catalog.ts` | noticeAccess→listSources/list_notice_sources; U | notice_source_manager; page/activeOnly catalog | HTTP에 G; list_notice_sources의 일반 공개 데이터 권한은 확대/축소하지 않음. manager access 검사 후 public catalog 조합 |
| A08 `src/app/notices/sources/[id]/page.tsx` | `src/notices/subscriptions.ts` 계열 get_my_notice_source; U | notice_source_manager는 management 추가 분기만, source ID/resource version | U+G가 성공할 때만 M/관리폼. 일반 source/subscription DTO 유지 |
| A09 `src/app/notices/actions/route.ts`의 request review/source/defaults | `src/notices/management.ts`: reviewRequest/manageSource/setDefaults → review_notice_source_request/manage_notice_source/set_notice_default_sources; U | notice_source_manager; request ID 또는 source ID 또는 settings singleton+정렬 source 집합 | U+G+M+정확한 action/payload digest; 피드·구독·수집·URL fetch 권한 불변 |
| A10 `src/app/notices/requests/page.tsx` | noticeAccess/sourceRequests(manage=false); U | 관리자 링크/hint만 G | G 실패는 일반 verified/own request 권리의 취소가 아님. 관리=true 요청은 G 필수 |
| A11 `src/app/qna/moderation/page.tsx`, `src/app/qna/moderation/[id]/page.tsx` | `src/qna/moderation.ts`: reportingAccess/moderationQueue/moderationCase → get_my_qna_reporting_access/get_qna_moderation_queue/get_qna_moderation_case; U | qna_moderator; queue/case·current/history/child content | U+G. is_moderator=false이면 private queue/detail 없음. 자기 신고 가능성은 별도 |
| A12 `src/app/qna/moderation/actions/route.ts`, `src/app/qna/moderation/forms.tsx` | moderateReport/finalizeHide/reviewReconsideration → moderate_qna_report/finalize_qna_hide/review_qna_reconsideration; U | qna_moderator; case/request/action·visibility/hide-action/version | U+G+M+action digest, restore/Policy B fence 보존; finalization도 새 인가 필요 |
| A13 `src/app/qna/evidence/[id]/route.ts?mode=moderator` | `src/platform/qna/evidence-vault.ts` openQnaEvidenceDelivery; 현재 getUser ID를 service begin에 전달 | qna_moderator; answer/revision/evidence/visibility, worker | U+G→P; service의 임의 p_auth_user_id는 더 이상 인가 입력 아님. claim/revalidate에서 live G; public mode로 hidden 우회 금지 |
| A14 같은 evidence route의 public mode | 기존 public visibility/deadline/mapping + service permit | 관리자 capability 없음; public current/history/child | 별도 public permit class; admin Held 여부로 일반 공개 읽기를 제한하지 않음. 기존 Policy B 유지 |
| A15 `src/app/admin/account-sanctions/page.tsx`, `src/app/admin/account-sanctions/[id]/page.tsx` | `src/admin/sanctions.ts`: sanctionAccess/sanctionQueue/sanctionDetail → my_account_sanction_access/get_account_sanction_queue/get_account_sanction_case/get_account_sanction_action; U | account_sanction_manager; trusted referral/action/subject·bounded page | U+G. 무제한 사용자/이메일 검색 없음. private verification/moderation note에 확장 불가 |
| A16 `src/app/admin/account-sanctions/actions/route.ts` | manageSanction/reviewSanctionAppeal → manage_account_sanction/review_account_sanction_appeal; U | account_sanction_manager; subject/referral/action/appeal·expected versions | U+G+M+action digest. Stage A privileged-target/self-target 거부 그대로 |
| A17 `src/app/account/sanctions/page.tsx`의 manager link | sanctionAccess; U | account_sanction_manager hint | G=false면 manager link만 없음. my_account_sanctions/appeal_my_account_sanction은 기존 본인 권리 |
| A18 `src/app/auth/actions/route.ts`, `src/app/account/withdraw/page.tsx` | `src/auth/withdrawal.ts` withdraw → withdraw_my_account; U | capability 필요 없음; 자기 account | 본인 탈퇴에 MFA/타인 승인 추가 금지. DB root/account 직렬화로 founder departure/epoch/cleanup 반영 |
| A19 `src/proxy.ts`, `src/app/auth/context.ts` | 세션 refresh/pageAuth/routeAuth | 공통 세션 처리 | 전체 인가를 대신하지 않음; private no-store/서버 client 요청별 분리 유지 |
| A20 `src/app/admin-fields.tsx`, 각 native form·DTO/parser | `src/auth/admin-freshness.ts`, `src/auth/verification-request.ts`, `src/notices/request.ts`, `src/app/qna/reports/request.ts`, `src/auth/sanction-request.ts` | 폼 precondition, 권한 아님 | M 필드를 원래 form에서 엄격 파싱·전달. 저장된 폼을 새 세션으로 제출하는 경우도 binding mismatch |

## 직접 PostgREST와 legacy overload

모든 public RPC는 HTTP/UI를 거치지 않는 `POST /rest/v1/rpc/<name>`도 공격 표면이다. locking RPC는 VOLATILE이며 read-only GET 호출이 실패한다고 POST 우회가 허용되는 것은 아니다. service_role/BYPASSRLS도 새 root/inbox/사용자 인가를 우회하지 못하도록 EXECUTE/DML을 명시적으로 닫는다. `SECURITY DEFINER` owner와 `SET ROLE`의 실제 catalog는 PF-05에서 검사한다.

현재044의 교체 signature는 다음과 같다. 아래 old signature는 역사적 drop 대상이며 live instance에 남았다고 주장하지 않는다. 실제 catalog에서 추가 overload/default argument 우회가 없음을 확인해야 한다.

| RPC | 현재 인자 타입 순서 | 이전 signature / 새 요구 |
| --- | --- | --- |
| decide_verification | uuid,text,text,integer,uuid,uuid,uuid | uuid,text,text,integer; G/M/operation 승인 없는 호출 거부 |
| revoke_verification | uuid,text,uuid,uuid,uuid | uuid,text; 동일 |
| review_notice_source_request | uuid,text,text,text,uuid,uuid,uuid | uuid,text,text,text; 동일 |
| manage_notice_source | text,text,text,text,text,text,text,uuid,uuid,uuid | text 7개; 동일 |
| set_notice_default_sources | text[],text,uuid,uuid,uuid | text[],text; 동일 |
| moderate_qna_report | uuid,uuid,text,text,text,uuid,uuid,uuid,uuid | uuid,uuid,text,text,text,uuid,uuid 및 더 오래된5인자; 동일 |
| finalize_qna_hide | uuid,uuid,uuid,uuid | uuid,uuid; 동일 |
| review_qna_reconsideration | uuid,uuid,text,text,text,uuid,uuid | uuid,uuid,text,text,text; 동일 |

042의 `manage_account_sanction(uuid,uuid,uuid,uuid,text,text,text,uuid)`와 `review_account_sanction_appeal(uuid,uuid,uuid,uuid,text,text,text)`도 같은 새 guard/operation approval을 추가하며 기존 own appeal에는 적용하지 않는다. 명시적 null/default omission은 승인 증거가 아니다. forward migration에서 구 signature를 유지해야 할 호환 필요가 생겨도 관리자 작업을 성공시키는 shim은 금지한다. old client는 안전한 재확인 오류로 끝난다.

protected read inventory는 `has_verification_reviewer`, `reviewer_verifications`, `authorize_verification_proof`, `my_notice_access`, `get_my_notice_source`, `list_notice_source_requests(p_manage=true)`, `get_notice_default_sources`, `get_my_qna_reporting_access`의 관리자 분기, `get_qna_moderation_queue/case`, `my_account_sanction_access`, `get_account_sanction_queue/case/action`이다. `notice_private.request_dto`, `is_manager`, `auth_private.admin_form_context/unrestricted_capability_id/require_fresh_admin`, `verification_reviewer_id`, `qna_private.moderator_id/require_moderator`, `require_sanction_manager/lock_account_sanction`의 중첩 호출도 새 경계를 통과해야 한다. metadata용 MIME read와 catalog route를 누락하지 않는다.

## Service-only RPC의 목적 분리

| 현재 service 경로 | 실제 RPC / 자원 | 현재 신뢰와 새 계약 |
| --- | --- | --- |
| Vault delivery | begin_qna_evidence_delivery(uuid,uuid,uuid,text,uuid), revalidate_qna_evidence_delivery(uuid,uuid), finish_qna_evidence_delivery(uuid,uuid); evidence_serving_permits | 현재 service-only getUser ID; 새 admin mode는 P만 수락. begin old overload revoke/drop, worker identity를 자격과 binding. revalidate에는 permit에서 얻은 actor/session, finish는 자기 permit만 terminal 처리 |
| Vault upload | allocate_qna_evidence_object, confirm_qna_evidence_object, qna_unpublished_evidence_object, finish_qna_unpublished_evidence_object | 사용자 대신 admin 권한을 행사하는 기능은 아님. 원 author/slot/question/version·합성 target만. delivery permit으로 upload/delete 불가; app 사용자 입력을 service 자유 경로로 쓰지 않음 |
| Vault conversion | qna_evidence_vault_inventory, verify_qna_evidence_conversion, retire_qna_evidence_conversion, close_qna_evidence_conversion, block_qna_evidence_conversion | 현재 maintenance authority. conversion worker로 범위 분리하고 byte/hash/old closure receipt를 신뢰 경계로 명시. user MFA flag로 실행 불가. 기존 Policy B와 closed journal 조건 보존 |
| Verification maintenance | expire_verification_applications, claim_verification_proof_cleanups, finish_verification_proof_cleanup, purge_withdrawn_verification_history | machine maintenance 자격/claim lease/deadline. 관리자가 열람하는 MFA permit과 구별. 새 map의 모든 copy를 cleanup하되 D-05 기한 연장 없음 |
| Account cleanup | pending_account_cleanups, finish_account_cleanup + auth.admin.deleteUser | server-only `src/platform/auth/lifecycle-admin.ts`; 앱에서 caller가 jobs/user_id를 지정하지 못함. withdrawn/epoch/roster 확인 뒤 Provider delete는 DB lock 밖. retry가 계정을 부활시키지 않음 |
| 새 root 작업 | ADR0004의 register/apply/deny/recover/status | 앱 service_role에 EXECUTE/DML/role membership 없음. dedicated principal+operation scope, user UUID만으로 등록/실행 불가 |

service-only 함수가 실행 가능하다는 이유로 현재 MFA가 적용된 것이라 하지 않는다. 기계 maintenance는 사람 MFA 대신 좁은 job/claim ACL이 필요하고, **사용자를 대신하는 private read/mutation은 P 또는 검증된 U+G가 필수**다. 모든 service RPC를 앱 runtime 하나의 광범위 비밀로 노출하는 기존 topology를 새 least-privilege 요구와 동일하다고 취급하지 않는다. 자격 분리는 E8/PF-05 추가 승인 대상이다.

## 상태 무효화와 실제 검증 oracle

모든 A01–A17 관리자 분기에 fresh 유효 세션/정확 capability 양성 대조군을 먼저 만들고, 같은 fixture에서 다음을 raw RPC와 native HTTP에 각각 적용한다: aal1; 서명만 유효한 old aal2; factor 삭제/재등록; password recovery/reset; session logout/refresh 지연; webhook drop; Hold 한 명/두 명/마지막; restriction release; grant revoke/regrant; Recovery 새 epoch; withdrawn/cleanup; 다른 resource/mode/session/worker permit; default/legacy signature. 기대는 관리자 private DTO 또는 bytes0/업무 상태0/성공 audit0이다.

G 실패로 manager boolean이 false가 되더라도 일반 사용자의 own verification, 공개 피드/구독, Q&A 공개 읽기, my sanctions/appeal/reconsideration, 탈퇴는 기존 조건대로 동작해야 한다. `src/app/account/sanctions/page.tsx`처럼 같은 페이지가 manager access를 조회하는 경우 새 helper가 throw하여 본인 권리 전체를 막지 않도록 안전한 false/nullable DTO를 설계한다.

R-02 정상/거부·replay/compromise의 상태/ACL은 ADR0004 §3/4, 파일 후보는 E1–E9, concurrency는 Lock Graph로 연결한다. Reviewer evidence는 A-ID × RPC signature × caller class × event × expected/actual 상태의 누락 없는 matrix, 실제 pg_proc/acl/role catalog, old/native form 보존, DB pre/post counts/hash, safe HTTP trace다. Provider event freshness·live snapshot의 정확한 지원이 PF-02에서 확인되지 않으면 전체 R-02는 계속 `PROVIDER_FEASIBILITY_BLOCKED`다. 실제 Production Auth/Storage 버전·설정과 배포 ingress는 별도 승인·재검증한다.
