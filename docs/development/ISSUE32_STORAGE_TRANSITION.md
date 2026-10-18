# Issue32 — Verification Proof Storage 전환·검증 계약

**문서 전용 / NOT_RUN / PROVIDER_FEASIBILITY_BLOCKED**. 이 문서는 실행 허가나 운영 명령어 모음이 아니다. [ADR0005](../decisions/0005-verification-proof-delivery.md)의 B안을 구현/시험/운영하기 전에 필요한 최소 절차다. [Task32](../../harness/tasks/32-security-policy-contract.md), [E7·PF-03](../exec-plans/32-security-policy-contract.md#기술-설계-해결--현재-실행-계획)을 따른다. Q&A 기존 [Vault runbook](QNA_EVIDENCE_VAULT.md)은 별개로 보존한다.

## 선행 조건

1. 별도 제한 실험/코드 범위·ADR 독립 리뷰·사용자 승인. 지금 SQL/계정/MFA/Storage 실행은 금지다.
2. 새 generated loopback stack과 합성 이미지, 보존 중인 기존 stack/volume/backup 불사용. pin은 Node24.11.1/npm11.6.2, Supabase SDK2.117.2/CLI2.120.0이며 실제 Auth/Postgres/Storage image digest는 시험 때 기록한다.
3. legacy Signed URL 생성 권한을 가진 모든 signer/maintenance/운영 경로 목록과 차단 계획. raw tokens/실제 proof를 evidence로 저장하지 않는다.
4. isolate·app HTTP·Storage origin·controlled CDN 경계도를 작성한다. hosted CDN 시험은 추가로 승인된 빈 비운영 project와 합성 데이터만 사용하며 production project/자격/notice_all은 접근하지 않는다.
5. immutable001–044/hash, private destination ACL, copy/retire/worker의 분리 자격, 외부 generation fence가 확인되어야 한다.

## 단계별 상태와 재개

| 단계 | 읽거나 쓰게 될 대상 / 관측 산출물 | 재개·실패 처리 |
| --- | --- | --- |
| T0 격리 | 관리자 발급/접근 admission 닫음; old signer 배포 제거와 direct sign ACL 목록 확인 | 구버전 앱이 한 개라도 발급하면 STOP; 새 grant 금지 |
| T1 inventory | 모든 verification_proofs/application·object_name/version·deadline·state와 실제 bucket 객체의 일치 목록, legacy host/transform/CDN 경로. application_id/logic ID 유지 | DB-only 목록으로 orphan/별도 version 누락을 무시하지 않음; 미확인 객체는 격리 |
| T2 계획 고정 | inventory_digest, closure_generation, 대상 개수·due 개수·바이트 합, 새 경로 random allocation, 기한과 mapping 예상 버전 | 실행 중 변경된 대상은 재조사; 오래된 전체 목록으로 COMPLETE 금지 |
| T3 copy | 원본 hash/byte_size/MIME 검증 후 새 private path에 upsert=false; 재다운로드 hash 일치, 같은 delete_by | 실패 시 old 유지/새 copy 미serving. due이면 양쪽 cleanup; deadline 연장 없음 |
| T4 retire | 모든 old exposed object/version remove, 경로 tombstone/nonreuse, 원본 존재·직접 요청 검사 | remove timeout은 성공 아님. RETIRE_FAILED; 재생성/old path rollback 금지 |
| T5 edge closure | provider purge/전역 폐쇄 acknowledgement + legacy origin, warm/cold signed URL variants의 새 요청 byte0 | 일부 edge 성공은 전체 증명 아님. CLOSURE_UNKNOWN, 재시도/격리 |
| T6 mapping READY | 새 bytes/metadata/deadline, old retirement와 closure certificate, inventory generation 일치 시 DB 짧은 transaction | 일치하지 않으면 신규 permit deny; copy 자체가 승인 근거 아님 |
| T7 전체 closure | T1 범위와 이후 업로드 watermark까지 재대조; 전체 legacy closure certificate 고정 | 하나라도 미해결이면 Bootstrap/전체 Hold 완료 불가 |
| T8 새 전달 검증 | fresh reviewer only 성공, no-store·direct deny, Hold/worker/Range/conditional 공격 matrix | 실패 기록 보존, 승인된 forward repair만 |
| T9 인계 | exact code/schema/manifest SHA, 목록 count/hash·기한, 최소 redacted receipt, 남은 topology gate | 독립 Reviewer와 운영 승인 전 release/grant 실행 금지 |

copy는 원본 보존의 수단이지 보존기간 갱신 사건이 아니다. P8 기간 숫자는 정하지 않는다. D-05의 pending 최대30일, 승인 결정/거절 통보 뒤7일, 신청 취소/탈퇴 pending의 즉시 삭제 대상과 withdrawn 최소 감사 최대90일을 그대로 적용한다. 실제 상태별 delete_by가 더 빠르면 그 값이 우선이다. 새 private copy·old object·변환 cache·backup 모두 해당 폐기 목적을 따라야 한다.

현재 `verification_proofs.object_name`은 immutable이다. 원본 필드를 새 path로 바꾸지 않고 `verification_object_map(proof_id,new_path,hash,size,mime,delete_by,version,state)`과 journal 후보를 추가한다. cleanup claim은 논리 proof 단위로 모든 active/retired copy를 식별한다. delete_by 변경·취소·탈퇴와 journal 전이는 동일 계정/application/proof 잠금 순서에서 대조한다. 네트워크 copy/remove/purge는 lock 밖에서 실행하고, finalize가 예상 버전·기한·실제 결과를 재확인한다. HTTP404만 보고 모든 버전 삭제 성공으로 조작할 수 있는 caller boolean은 받지 않는다.

## 격리 시험 oracle

| 시험 | 필수 assertion / 보관할 최소 증거 |
| --- | --- |
| Old URL | single/bulk, anon/auth, transform·download parameter와 직접 origin의 구 URL을 전환 전에 생성. fresh client/새 network에서 Hold COMPLETE 후 원본 bytes/hash가0. URL/token은 메모리에만 |
| CDN | token별 warm/cold, query variants, edge/location별 cache hit/miss·Age, purge acknowledgement 의미. 승인된 hosted 환경 없으면 HOSTED_NOT_RUN; 로컬 결과로 대체 금지 |
| Conditional/range | Range0-/suffix/multirange, If-Range, If-None-Match/If-Modified-Since, HEAD, keep-alive 새 요청. 새 proxy의416/deny에는 bytes0; old endpoint의304/부분206은 실패로 분류 |
| Integrity/retention | 모든 복사본 hash/size/MIME/ID/이력과 delete_by 동일. deadline 도달·cancel/withdraw·cleanup lease 경합에서 due copy 재노출0 |
| Permit race | DB issue/claim, download 완료 전후, revalidate 뒤/response handoff 전, close callback 전후 각각 barrier. Hold deny 이후 새 claim0, COMPLETE 당시 unresolved permit0 |
| Worker | read 중 중단, after 실패, 응답 연결 단절, 프로세스 kill/재시작·구 worker 지연 복귀. 증명 없는 orphan은 active/CLOSING 유지. timeout으로 release하면 FAIL |
| Q&A | public current/history/child·old signed URL 폐쇄와 Policy B 기존 회귀 별도 실행. moderator 경로만 새 admin guard; hidden moderator bytes를 public permit으로 읽을 수 없음 |
| Restore | 전환 전/중/후 backup을 각각 격리 복원. external disposal/closure generation 적용 전 access0, old path/이미 폐기한 proof 재생성0 |

증거의 단위는 `(subject SHA, provider image/config, topology, case ID, command, observed status/bytes/count/hash, result, limitations)`다. synthetic source 전체 bytes·token·cookie·OTP·원본 로그는 commit하지 않는다. 실제 client가 이미 받은 bytes의 잔여 위험과 서버/CDN에서 새로 준 bytes의 실패를 혼동하지 않는다.

## 운영 승인과 중단

실운영은 실제 proof inventory 접근 자체부터 별도 승인 대상이다. 담당자·최소 자격·backup 접근/폐기·실제 CDN 관리권과 폐쇄 책임, maintenance 일정·D-05 기한 준수, exact release/forward migration/전환 manifest, 복구 rehearsal을 확인해야 한다. 실제 폐쇄 증거가 없으면 `PROVIDER_FEASIBILITY_BLOCKED`를 유지하고 사용자에게 가능한 대안과 필요한 승인만 보고한다. 이 문서 작성 세션에서는 어떤 단계도 실행하지 않는다.
