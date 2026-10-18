# Issue32 — PostgreSQL 잠금 그래프와 경쟁 검증 계약

기준 `f77815f1777e5afad14dd121a6a9eb075dc366cb`, canonical001–044. **R-06 High/OPEN; DESIGN_SELECTED_FEASIBILITY_PENDING; 실제 PostgreSQL 경쟁 NOT_RUN**. 정적 순서 분석은 deadlock-free 판정이 아니다. [ADR0004](../decisions/0004-admin-security-protocol.md), [Surface](ISSUE32_ADMIN_SURFACE.md), [E1/E9/PF-06](../exec-plans/32-security-policy-contract.md#기술-설계-해결--현재-실행-계획)과 함께 읽는다.

## 읽는 방법과 공통 특성

`A`=auth_private.accounts, `C`=account_capabilities, `R`=operational_restrictions, `V`=member_verifications, `App`=verification_applications, `Proof`=verification_proofs, `Q/Ans`=qna_private.questions/answers, `Vis`=content_visibility, `Case`=report_cases, `E`=evidence_uploads, `Map/J`=evidence_object_map/evidence_conversion_journal, `Permit`=evidence_serving_permits. U=`FOR UPDATE`, S=`FOR SHARE`, NKU=`FOR NO KEY UPDATE`, W=INSERT/UPDATE/DELETE가 획득하는 행/인덱스 lock, NL=명시 row lock 없는 MVCC read다. 생략한 schema는 이 범례를 따른다.

아래의 SQL 함수에는 Provider/HTTP/network 호출이 없다. 각각 **호출 transaction 전체**가 commit/rollback 단위이고, 여러 RPC 호출을 하나의 transaction처럼 간주하지 않는다. 현재001–044는 관련 runtime 함수에 일관된 `lock_timeout/statement_timeout`을 설정하지 않는다. 서버/session 설정에 의존하며 그 실제 값은 미조회다. 따라서 현재 timeout/deadlock의 실제 응답도 NOT_RUN이다. 예외를 잡아 성공 처리하는 새 wrapper는 금지한다.

SELECT는 테이블 AccessShare, row-lock SELECT는 RowShare, DML은 RowExclusive 등 암묵 table lock도 가진다. FK 검사/unique index 대기/ON CONFLICT/DELETE cascade/constraint trigger가 추가 간선을 만든다. 다음 표는 **명시 row lock과 소스에서 확인되는 DML·호출 간선**이고 실제 catalog/pg_locks로 implicit 간선을 완성하는 PF-06이 필수다. 007의 `LOCK TABLE nickname_claims,account_profiles ACCESS EXCLUSIVE`는 migration 시간에만 존재한다. 관련 runtime SQL에서 advisory lock은 발견되지 않았으며 새 설계도 advisory lock에 보안을 맡기지 않는다. 이 구별은 [PostgreSQL locking 문서](https://www.postgresql.org/docs/current/explicit-locking.html)를 따른다.

## 1. 현재 관리자·보안 helper별 그래프

| 함수 / 최종 정의 | 획득 순서·호출 | 경합 주체 / 위험 |
| --- | --- | --- |
| auth_private.unrestricted_capability_id /041 | A(actor) S → R(actor) S → C(actor,cap) S; active Auth join은 NL | revoke/regrant·restriction·withdraw와 경쟁. **R→C** |
| verification_reviewer_id, qna_private.moderator_id, notice_private.is_manager /041 | 위 helper 호출 | 각각 reviewer/moderator/notice 읽기와 중첩. is_manager는 owner UUID만 믿지 않음 |
| auth_private.admin_form_context /044 | active_account_id NL → A(actor) S → C S → R S | **C→R**,041과 반대. 이후 context를 다시 호출해도 이미 확보한 lock만 재사용해야 함 |
| auth_private.require_fresh_admin /044 | active_account_id NL → A(actor,subject) UUID순 U → admin_form_context(A/C/R S 재검사) | actor/subject 양순서와 duplicate action; SHARE→UPDATE 승격 피함 |
| auth_private.require_sanction_manager /042 | unrestricted_capability_id 호출 | 다른 capability를 포함하지 않음 |
| auth_private.lock_account_sanction /042 | A(actor,subject) UUID순 U → R(actor) S → C(actor) S; subject C 존재 NL | **R→C**,044와 반대. subject가 privileged이면 거부 |
| rotate_capability_grant_version /041 BEFORE trigger | C DML 행 잠금 뒤 new.grant_version 갱신만 | 직접 DML/운영 grant; 새 테이블 lock 없음 |
| rotate_restriction_version /041 BEFORE trigger | R DML 행 잠금 뒤 new.sanction_version 갱신만 | restriction ABA, no-op update도 세대 변경 |
| sanction_capability_transition /042 AFTER trigger | C W 이후 account IDs 정렬 → R U/W → account_sanction_state W | **C→R→state**. account lock을 뒤에서 추가하는 수정은 금지 |
| verification_review_version, notice_private.management_version /044 | App/V/events 또는 source_audit NL hash | 자체 lock 없음, 상위 resource 잠금/일관 snapshot 필요 |
| active_account_id /004 | A/auth.users NL | Provider 현재 session/factor 검사 없음 |

## 2. Verification·탈퇴·정리

| 함수 / 최종 정의 | 순서·호출·DML | 경합 actor/subject / 수정 필요 |
| --- | --- | --- |
| has_verification_reviewer /008, reviewer_verifications /044 | reviewer helper(A→R→C); reviewer rows는 NL, admin_form_context 추가 | reviewer 권한 변경/subject 탈퇴/expiry. 기존043 VOLATILE 호환도 회귀 |
| authorize_verification_proof /010 | reviewer A/R/C S → App로 subject NL 발견 → **subject A U** → App U → Proof U → verification_events INSERT | reviewer→subject의 비정렬 계정 순서. 두 reviewer가 서로 대상이면 역방향 위험; new proof permit 함수로 정렬 선잠금 |
| decide_verification /044 | App subject NL 발견 → require_fresh_admin(actor,subject) → subject A U 재확인 → App U → Proof U → App/V/events W | 둘의 A U 이후 resource; App transition/retention/state consistency triggers 호출 |
| revoke_verification /044 | App subject NL 발견 → require_fresh_admin(actor,subject) → subject A U → review_version → V W/events INSERT | subject restriction·탈퇴·다른 review. 전체 App/V 순서 재검사 |
| create_my_verification /009, cancel_my_verification /009 | owner A U → App INSERT 또는 App U/W → Proof INSERT/W(또는 retention trigger) | 일반 신청자의 권리; 새 admin MFA를 요구하지 않음 |
| verification_upload_allowed /010(Storage RLS helper) | owner A U → App U → Proof U; storage.objects INSERT의 policy 실행 | Provider Storage transaction과 앱 상태 경합. 객체 row lock의 실제 선후는 PF-03/06 catalog 필요 |
| finalize_my_verification /010 | owner A U → App U → Proof U/W, Storage metadata NL | upload/expiry/cleanup. 네트워크 upload 완료는 별도 RPC 밖 |
| expire_verification_applications /009 | due account batch A U SKIP LOCKED → App W → retention Proof W/events INSERT | 현재 정렬 account 기준; 새 root/lifecycle gate 필요 범위 확인 |
| verification_immutable_transition /008 | App W 아래 immutable/상태 검사 NL | 새 cross-account lock 없음 |
| verification_retention_transition /013(009 trigger 유지) | App W → Proof W로 deadline 축소 | application→proof 순서, due 처리 유지 |
| verification_proof_guard /012, verification_terminal_deadline_guard /013 | Proof W 아래 App/accounts NL | **Proof→App read**는 명시 잠금 아님. 이를 뒤늦은 App U로 바꾸면 역순 발생 |
| verification_state_consistency /011 deferred constraint | App 변경 뒤 commit 시 V/App 상태 NL 확인 | deferred 시점·rollback 포함; 새 epoch/receipt deferred 검사와 함께 시험 |
| withdraw_my_account /004 | A(self) U/W → lifecycle AFTER triggers → nickname_claims W → cleanup_jobs INSERT | root/last-manager 현재 없음. self 탈퇴는 허용, 새 root는 A보다 먼저 |
| remove_withdrawn_recoveries /003 | A W 아래 password_recoveries DELETE | 탈퇴와 password recovery 소비 경합 |
| withdraw_verification /012 | A W 아래 App pending W → retention Proof W → verification_events INSERT | decided proof 기한 유지. application/proof 정렬·batch 비교 필요 |
| notice_private.withdraw_preferences /022 | A W 아래 subscriptions DELETE → subscription_initializations DELETE → write_windows DELETE → source_requests requester unlink W → source_audit actor unlink W | 일반 notice mutation과 경합. 감사 row 삭제가 아닌 익명화 유지 |
| pending_account_cleanups /006 | cleanup_jobs U SKIP LOCKED → lease W; archive_identity NL | job만 잠그고 commit. 뒤에 account를 잠그는 새 nested 함수 금지 |
| finish_account_cleanup /001 | withdrawn A U → provider identity 부재 NL → archive_identity NL → profile/nickname DELETE → A.auth_user_id W → cleanup_jobs W | provider delete는 TS retryCleanup의 **별도 network 호출** 후 별도 RPC. 기존 archive identity 보존 |
| claim_verification_proof_cleanups /012 | Proof U SKIP LOCKED → lease W | proof만 claim; network remove 전에 commit. account로 역순 진입 금지 |
| finish_verification_proof_cleanup /012 | Proof W by proof_id/claim_token | proof만 처리. 새 mapping 다중 copy의 낮은 순위 자원과 일치 필요 |
| purge_withdrawn_verification_history /012 | A U SKIP LOCKED(batch withdrawn_at/account order) → verification_events unlink/delete → App reviewer unlink → completed Proof DELETE / pending Proof unlink → App DELETE | 다수 actor/subject 참조 App 공유 가능. **A 선택 순서가 UUID 전역순과 다름**; 새 purge는 대상 전체 UUID 선잠금/짧은 batch 필요 |
| ensure_my_account /001, set_my_nickname /004(007 정규화 연결) | A INSERT/SELECT U; profiles/claims W와 initialization trigger | 초기 account FK/unique-index; governance helper가 A 뒤 root를 새로 요청하면 안 됨 |
| consume_my_password_recovery /004 | A U → password_recoveries W | 새 관리자 reset/epoch prefix와 결합하되 일반 복구 의미 유지 |

## 3. Notice·Q&A·Sanctions와 Permit

| 함수 / 최종 정의 | 순서·호출 | 경합과 필요한 대조 |
| --- | --- | --- |
| notice_private.require_account /018 | ensure_my_account → A U | mixed user/admin RPC가 먼저 호출하므로 **root를 이 뒤 helper에서 새로 잠그면 역순** |
| notice_private.require_manager /022 | require_account → is_manager | 새 root/actor guard를 최상위 RPC prefix로 옮겨야 함 |
| my_notice_access/get_my_notice_source /044 | require_account A U → is_manager/admin_form_context → resource NL | 일반 DTO/관리 DTO 분리, A→root 역순 추가 금지 |
| list_notice_source_requests /022 + request_dto /044 | require_account → is_manager; manager DTO에서 request row S → admin_form_context | DTO에서 이른 rank의 **새** lock 금지. 상위에서 guard prelock/context 전달 |
| review_notice_source_request /044 | fresh admin → source_requests U → 연결 notice_sources S → requests W/audit INSERT | source manager끼리/withdraw requester 익명화와 경쟁 |
| manage_notice_source /044 | fresh admin → notice_sources U/W → source_audit INSERT | source source_id/collector attestation 유지 |
| get_notice_default_sources /022 | require_manager → default_sources NL | 읽기에도 G 적용 |
| set_notice_default_sources /044 | fresh admin → notice_private.settings U → sources source_id순 S → default_sources DELETE/INSERT → audit | source update/default selection 경쟁. settings를 뒤에서 획득하지 않음 |
| initialize_account /018 AFTER insert | 새 A W → settings S → sources source_id순 S → initialization/subscriptions INSERT | 일반 가입과 defaults 변경 경합; root가 필요하면 entry에서 먼저 |
| require_moderator /036, get_qna_moderation_queue/case /044 | moderator helper → private case/history reads NL → admin_form_context | 새 G/context는 private 데이터 반환 전 한 번, nested helper의 새 역순 lock 없음 |
| get_my_qna_reporting_access /036 | reporter_id(A U→R S), moderator_id(A/R/C S) | 일반 신고 hint와 admin hint 분리; root prefix를 미리 또는 별도 guarded read로 구성 |
| moderate_qna_report /044 | fresh admin → Case U → hide/restore일 때 lock_moderation_target(Q U→Ans U) → Vis U → case/Vis/actions/events W; hide이면 finalize_qna_hide 중첩 | 중첩 finalize가 이미 보유한 prefix 외 새 account/root 잠금을 얻으면 안 됨 |
| finalize_qna_hide /044 | fresh admin → Case U → Q U→Ans U → Vis U → evidence_target_closed → active Permit count NL → actions/case/Vis/events W | count만으로 deadlock-free 아님. admission이 Q/Vis S를 쓰므로 완료와 직렬화. network drain 기다리지 않고 waiting 반환 |
| review_qna_reconsideration /044 | fresh admin → reconsideration_state U/W → events INSERT | own request와 경쟁, 구 action/visibility precondition 보존 |
| lock_moderation_target /036 | canonical Q U → 해당 Ans U | 질문/답변 ID로 parent NL 발견 후 관계 재검사 |
| evidence_target_closed /038 | Q/Ans/Vis가 상위에 있음 → E S → Map S → J S → retired_evidence_paths S → storage.objects(new) S; old Storage 부재 NL | 전체 current/history/child loop sorted evidence IDs. FK/Provider Storage row 간선은 실제 검증 |
| begin_qna_evidence_delivery /041 | requester A S → moderator R S→C S → Q S→Ans S→question Vis S→answer Vis S → revision/E/Map NL → Permit INSERT | 현재 사용자 ID는 service 주장. 새 P/G/ordered caps→restrictions prefix 필요 |
| revalidate_qna_evidence_delivery /041 | **Permit S → A S → R S→C S → Q S→Ans S→Vis S**, mapping NL | **Permit→Account** 역순. 새 설계는 permit NL 발견→prefix/resources→Permit S 또는 U, 관계 재검사 |
| finish_qna_evidence_delivery /035 | Permit W만 | terminal-only. account/root/revalidation을 finish 안에 추가하지 않음 |
| allocate_qna_evidence_object /035 | author A S → V S→R S → Q S → E U → Map INSERT | author upload 경계. 새 admin logic로 일반 업로드를 막지 않음 |
| confirm_qna_evidence_object /035 | E U → Map U/W; storage metadata NL | download/hash는 TS에서 별도 network. permit/state를 조작하는 권한 없음 |
| qna_unpublished_evidence_object /035 | E U → mapping NL | claim/read 반환 후 remove network; recheck 후 finish |
| finish_qna_unpublished_evidence_object /035 | E DELETE(미첨부)와 FK cascade/Map | 실제 cascade graph 필요. 다른 actor/account에 역순 lock 추가 금지 |
| qna_evidence_vault_inventory /035 | E/Map/J/storage.objects NL | bounded read-only maintenance, arbitrary actor context 아님 |
| verify_qna_evidence_conversion /035 | Map U→J U/W; E/storage NL | bytes 검증은 외부 worker, DB lock 밖 |
| retire_qna_evidence_conversion /035 | Map U→J W | conversion order 유지 |
| close_qna_evidence_conversion /035 | Map U→J U/W, Storage/E NL | 기존 caller boolean은 trusted conversion worker의 경계; 신규 verification closure에 boolean만 복제 금지 |
| block_qna_evidence_conversion /035 | J W만 | terminal failure marker, Map/account로 역순 접근 금지 |
| guard_evidence_storage_path /035 BEFORE Storage trigger | storage.objects W 아래 retired_paths/Map **NL** 검사 | 명시 reverse row lock은 현재 없음. 향후 trigger에 Map U를 넣지 않음 |
| my_account_sanction_access/queue/case/action /042 | require_sanction_manager A/R/C S; case는 account_sanction_referral의 Case S; DTO NL | referral actor/subject relation 최소 노출 유지 |
| manage_account_sanction /042 | subject NL 발견 → ordered A U→actor R S→C S → subject R U→sanction_state U → referral Case S(필요시) → R/action/state W | actor와 subject 양순서, capability trigger·withdrawal과 교차 |
| review_account_sanction_appeal /042 | subject NL → lock_account_sanction → appeal_state U/W → appeal_events INSERT | 본인 appeal/다른 reviewer와 경쟁 |
| my_account_sanctions/appeal_my_account_sanction /042 | sanction_owner_id A U → own history NL 또는 appeal/state INSERT | 일반 자기 권리, 새 관리자 MFA 없음 |
| immutable_account_sanction_history /042 | action/appeal/event UPDATE/DELETE 시 즉시 예외 | 사건 수정 금지, 사후 성공 audit 조작 불가 |

## 4. 관련 일반 기능·Trigger의 추가 간선

전체 그래프는 admin helper만으로 닫히지 않는다. 다음 경로는 같은 account/resource를 공유한다. 새 구현 범위에서 필요해진 SQL 함수 재정의는 E1 exact function 목록에 포함하며 정책 변경 권한으로 확대하지 않는다.

| 함수군 | 현재 간선 / 계획 |
| --- | --- |
| auth_private.qna_writer_identity /014 | A U→V S→R S. 일반 Q&A write/acceptance/helpfulness/currentness가 사용. account 이후 provider/root를 새로 lock하지 않게 한다 |
| create_qna_answer /037 + capture_answer_revision /025 | writer prefix→Q **S**→E U(official)→write window W→Ans INSERT→revision INSERT→trigger의 Q UPDATE. **Q SHARE→UPDATE 승격 가능성**을 발견; 동시 두 author의 잠재 cycle, 실제 재현 NOT_RUN. 필요한 forward 수정은 처음부터 Q U로 선택하고 PF-06/Stage A 회귀 후 scope 승인 |
| edit_qna_question/delete_qna_question /037 | writer→Q U→revision/write/attribution; delete cascade/snapshot guard. 이 함수는032 뒤037이 최종 정의임 |
| edit_qna_answer /037 | writer→Q S→Ans U→E U(필요시)→revision/window W. 새 답변 insertion과 다르게 trigger의 parent update 조건은 INSERT일 때만 |
| begin_qna_evidence /037 | writer→Q S→upload E INSERT | cleanup/parent hide와 경쟁 |
| set_qna_acceptance /037 | writer→Q NKU→target Ans S→acceptance state/event W | Q lock mode와0004 user/generation guard 변경의 상호작용 시험 |
| set_qna_helpfulness/set_qna_currentness /037 | writer→Q S→Ans S→reaction state/window/event W | 기존 D09/D10/D11 의미·archive preservation 회귀 |
| submit_qna_report /036 | reporter A U→R S→Case U/INSERT→Q S→Ans S→Vis S→submission/state W | case→resource는 moderator와 일치; 같은 subject/account의 Hold/withdraw와 경쟁 |
| request_qna_reconsideration /036 | recourse_owner_id A U→own action/기존 request NL→request/state INSERT | 관리자 승인으로 자동 복구하지 않음 |
| prepare_question_revision/prepare_answer_revision /025 | Q/Ans W 아래 새 revision 필드 계산 | 별도 row lock 없음 |
| capture_question_revision/capture_answer_revision /025 | Q/Ans W→immutable revision INSERT; answer INSERT는 Q W | parent lock은 최초에 충분한 mode로 확보해야 함 |
| initialize_content_visibility /035 | Q/Ans INSERT→Vis INSERT | FK/unique 경합 포함 |
| guard_revision_snapshot/guard_acceptance_event/guard_helpfulness_event/guard_currentness_event/guard_moderation_history | 기존 row W 아래 변경 거부 또는 parent 부재 NL | 새 reverse lock을 추가하지 않음; cascade semantics 보존 |
| retain_qna_attribution/guard_archive_nickname /014 | archive_nickname_reservations INSERT unique 대기→archive_identity W; nickname claim 아래 reservation NL | account/profile cleanup과 공유; 실제 unique/FK 간선도 시험 |
| notice claim_write/자기 구독/요청 취소 | A U→resource/window/subscription W, source/settings S 분기 | withdrawal trigger와 행 집합이 겹치므로 root 이후 대상 account를 일찍 잠금 |

## 5. 선택한 새 획득 순서

새 보호 함수는 필요한 ID 집합을 NL로 발견한 뒤 **잠근 상태에서 관계/버전을 다시 확인**한다. 발견 중 값이 달라지거나 뒤늦게 더 낮은 순위의 lock이 필요해지면 rollback/restart하며 중간에 뒤로 돌아가지 않는다. 전체 actor/subject/감사 FK 대상 계정을 처음에 확정한다. 같은 table 내 복수 UUID/text key는 bytewise 고정 순서로 잠근다.

| Rank | 자원 / mode | 적용 |
| --- | --- | --- |
| 0 | installation/root singleton S(ordinary protected operation), U(bootstrap/recovery/deny/founder withdrawal/restore) | 없어도 새로 초기화하지 않고 SEALED. root 후 account; root lock을 나중 helper에서 얻지 않음 |
| 1 | Provider auth.users → sessions → factors → 필요한 AMR, 각 key순 S | live auth guard만. deny/withdraw cleanup은 불필요 Provider lock을 생략. 정확한 Provider 내부 writer 순서는 PF-02/06 pending |
| 2 | A 전체 UUID순; read S, mutations·subject lifecycle U | 필요한 최강 mode를 처음 취득. read→update 승격 금지 |
| 3 | admin_security_state / session_binding / roster key순, S 또는 U | Hold/epoch와 admission 직렬화. 거부 상태는 mutate 없이 읽어도 즉시 deny |
| 4 | C(account,capability)순 S 또는 U | missing row는 A U와 모든 허용 writer의 같은 규칙으로 insert phantom을 막음 |
| 5 | R(account)순 S 또는 U, V와 account sanction state의 필요한 행 | capability transition trigger가 R/state를 얻기 전 prefix 확보. 멀티 grant는 C 전체/R 전체 선잠금 뒤 DML |
| 6V | verification App→Proof→신규 Map→conversion journal→retired path/Storage metadata | actor/subject A는 이미 있음; due/copy/cleanup 같은 순서 |
| 6N | notice settings(필요시)→source_requests(필요시)→notice_sources source_id순→defaults/subscriptions/windows | 각 기능의 실제 조합만 잠금; audit는 후순위. 다른 모듈과 같은 transaction 결합 금지 |
| 6Q | Case→Q→Ans→question/answer Vis→revision/E→Map→J→retired paths→Storage metadata | evidence_target_closed와 whole-child closure에서 전체 집합 정렬. Q INSERT trigger upgrade 제거 후보 |
| 6S | account sanction state→referral Case→appeal state | R은 rank5에서 먼저; 기존 privileged-target 차단 유지 |
| 7 | request/delivery Permit by ID | claim/revalidate/finalize가 모든 앞 상태 재검사. finish는 permit-only terminal fast path |
| 8 | operation/confirmation/receipt·audit/outbox의 결정된 ID | 필요한 referenced parent는 앞에서 확보, 새 앞순위 FK 대기 금지. unique conflict는 transaction rollback |

이 순서는 **앱이 제어하는 함수의 선택 규칙**이다. auth/Storage Provider 내부 transaction과 FK/cascade/DDL까지 검증하지 않고 전체 DB에서 cycle이 없다고 말하지 않는다. Provider 내부 순서와 안전하게 맞출 수 없으면 PF-02/06 차단, 별도 adapter/architecture 재검토다.

`finish_*`의 terminal-only fast path와 `pending/claim_*`의 job-only transaction은 높은 rank만 잠그고 즉시 끝낼 수 있다. 단, 그 transaction 안에서 나중 account/root/다른 resource로 이동하지 않는다. claim→network→finish는 세 구간으로 나누고 claim lock은 network 이전 commit한다. 주기적 expiry/purge가 여러 계정을 처리하면 대상 계정 전체를 UUID순 선잠금하거나 한 계정씩 transaction을 끝낸다.

Hold는 rank0/2/3에서 deny/epoch commit 후 lock 해제, 별도 worker drain, 새 finalize transaction 순이다. **Account 또는 root lock을 보유한 채 network/Provider/MFA/CDN/permit drain/사용자 확인을 기다리는 것은 금지**다. finalization은 기다리지 않고 COMPLETE 또는 CLOSING을 반환한다. 일반 탈퇴의 lifecycle commit도 drain 완료를 기다리지 않는다.

## 6. 필요한 forward 함수 수정 범위

현재001–044를 수정하지 않는다. E1의 새 forward 후보에서 다음 경계를 명시적으로 대체한다.

- 041 `unrestricted_capability_id`, verification_reviewer_id/moderator_id/is_manager와 begin/revalidate delivery; 044 admin_form_context/require_fresh_admin,8 mutation와 protected reads.
- 042 require_sanction_manager/lock_account_sanction, manager reads/manage/review; sanction_capability_transition은 C→R 의미를 보존하며 전용 wrapper가 ordered prefix를 확보하도록 ACL/대상 집합 계약을 보강한다.
- 010 authorize_verification_proof는 새 metadata/permit 인터페이스로 교체한다. reviewer→subject 비정렬 획득을 제거한다.
- 004 withdraw_my_account/consume_my_password_recovery,001 finish_account_cleanup의 root/lifecycle/epoch 진입점;012 expiry/cleanup/purge/withdraw_verification과013 retention의 mapping 연동. 일반 권리·기한은 그대로다.
- 022/044 mixed Notice read의 root→A prefix와 request_dto의 이미 검증된 context 사용,036 reporting access의 mixed branch. 035/038/039/041 evidence claim/revalidate/finish/closure 호출을 순서대로 통합한다.
- 추가 발견인037 create_qna_answer의 Q 승격,012 purge의 계정 batch 순서는 **SCOPE_REVIEW_REQUIRED**. 정확한 재현·수정 범위를 리뷰하기 전 해당 forward를 구현 승인으로 취급하지 않는다.

신규 Bootstrap/Recovery는 rank0 U→두 A ordered U→security/bindings→C 전체→R 전체→operation/receipt/audit를 원자 처리한다. permit/confirmation의 사전 읽기는 NL이고 마지막에는 잠그고 재검증한다. 상태를 먼저 consume한 뒤 계정으로 돌아가지 않는다. 모든 부여 함수에 같은 prefix를 강제할 수 없으면 direct DML 권한을 닫고 STOP한다.

## 7. 실제 PostgreSQL barrier·rollback assertions

새 테스트는 mock/PGlite가 아닌 별도 승인된 실제 다중 연결 PostgreSQL이다. control connection C0, actor connection C1/C2, 필요 worker/Auth connection C3를 사용한다. 고정 sleep만으로 겹쳤다고 하지 않고 test-only barrier와 pg_stat_activity.wait_event_type=`Lock`, pg_locks, pg_blocking_pids를 관측한다. barrier hooks는 격리 시험에서만 허용하며 production 함수에 디버그 우회로를 남기지 않는다.

실험 후보 한도는 `lock_timeout=2s`, `statement_timeout=5s`, `idle_in_transaction_session_timeout=5s`다. 실제 운영값은 별도 승인/부하 검증하며 이 숫자는 보존기간이 아니다. 최종 효과 확인은 lock 획득 후+commit 직전에 만료를 다시 검사한다. 40P01(deadlock),55P03(lock timeout),57014(statement cancel),40001(serialization/conflict)을 구별해 저장한다. 예외 후 transaction을 전부 ROLLBACK하고 기존 행/audit/permit 원자성을 관측한다. root apply를 자동 재시도하지 않는다.

| Race ID / barrier | 필수 assertions |
| --- | --- |
| L01 041 read R 획득 / capability transition C 획득의 양순서 | 현 기준 potential cycle의 실제 재현 여부 별도 기록. 새 순서에서는 모두 C→R; 예상 밖40P01은 FAIL. victim rollback에서 partial grant/audit0 |
| L02 042 sanction/044 mutation actor·subject 교차 | 전체 A UUID순 동일, self/privileged target 여전히 deny; fresh 대조군 성공, old grant/restriction 폼0 |
| L03 proof reviewerA→subjectB와 reviewerB→subjectA | 기존 비정렬 잠금의 재현 여부, 새 sorted prefix, Hold/withdraw 우선 순서에서 proof bytes0 |
| L04 permit revalidate와 Hold/finalize/finish | Permit→A 역순 제거. Hold commit 뒤 account lock 미보유, finish는 account 대기 없음. stale revalidate deny, unresolved worker는 CLOSING |
| L05 두 founder 동시 탈퇴, cleanup와 Recovery/deny | 둘 다 자발 탈퇴 가능, roster0→RECOVERY_NEEDED, departed quorum0, restricted/withdrawn 부활0. 일반 사용자의 탈퇴도 성공 |
| L06 두 bootstrap/응답 유실/lock 만료 | external dispatch 최대1, final10/audit/receipt/consumption all-or-nothing. deadline 직전·동일·초과와 wait 후300초 경계 거부 |
| L07 hide/restore와 evidence begin/revalidate, current/history/child | admission/resources/permit 일관, old visibility/hide action 거부. Policy B 기존 테스트 결과와 분리 |
| L08 expiry/purge/Storage copy와 proof read/decision/withdraw | delete_by 연장0, 폐기된 원본 재노출0, App/Proof/map의 partial transition0, 실패 copy는 READY 아님 |
| L09 두 일반 author의 같은 Q answer INSERT와 hide | Q SHARE 승격을 실제 관측; 수정 후보에서 처음부터 U, revision/first_answer_at/history 보존. 발견이 확장되면 scope 재검토 |
| L10 Provider 직접 factor unenroll/reset/logout/refresh와 G | 실제 Auth writer가 row-lock barrier와 직렬화됨, old session effect0. Provider 측 skip-locked/timeout도 안전한 deny; 누락 경로가 있으면 PF-02 FAIL |
| L11 trigger/FK/ON CONFLICT/cascade·batch cleanup | pg_proc/pg_trigger/pg_constraint inventory와 실제 wait graph 대조. 새로운 parent 계정/Map 잠금을 뒤에서 얻으면 FAIL |

정상 경쟁은 C0 barrier release 후 합법한 한 순서로 끝나야 한다. 고의 역순 control case에서는40P01 또는 설정된 timeout을 실제 관측해 test harness가 교착/대기를 감지하는지 확인한다. 그 control의 오류는 새 설계 정상 case의 PASS가 아니다. 각 failure의 transaction 전후 full scoped rows/hash, consumed marker, 성공 audit, 기존 적법 grant, root/epoch와 caller receipt를 비교한다. SQL error만 캡처하고 부작용 검사를 생략하지 않는다.

Reviewer에게 source function→최종 pg_proc 정의/ACL→trigger/FK→lock rank→race ID의 대조표와 redacted wait graph/SQLSTATE/rollback 결과를 넘긴다. 실제 Production에는 정확한 PostgreSQL/Auth/Storage 버전, timeout·pool/role·지원 schema·DDL 배포 순서와 운영 회복 책임을 별도 확인한다. 정적 그래프만으로 R-06/F-05를 CLOSE하지 않는다.
