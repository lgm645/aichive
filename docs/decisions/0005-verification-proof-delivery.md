# ADR 0005 — Verification Proof의 이전 URL 폐쇄와 인증 전달

- 기준: `f77815f1777e5afad14dd121a6a9eb075dc366cb`, 2026-10-18 KST.
- 결정 상태: **DESIGN_SELECTED_FEASIBILITY_PENDING**.
- R-03 폐쇄 증명 상태: **PROVIDER_FEASIBILITY_BLOCKED**. 구현·전환·운영 승인이 아니다.
- 연결: [정책 P4/D-05](0003-contest-admin-security-policy.md), [보안 프로토콜](0004-admin-security-protocol.md), [전환 절차](../development/ISSUE32_STORAGE_TRANSITION.md), [경로](../security/ISSUE32_ADMIN_SURFACE.md), [잠금](../security/ISSUE32_LOCK_GRAPH.md), [PF-03/E7](../exec-plans/32-security-policy-contract.md#기술-설계-해결--현재-실행-계획).

## 현재 사실과 완료 조건

`src/app/account/verification/proof/[id]/route.ts`는 `reviewerProof`→`authorize_verification_proof`→`proofSigner`의 결과를 302 Location에 넣는다. `src/platform/auth/verification-config.ts`의 signedSeconds는60이다. 기존010 RPC는 reviewer/subject/application/proof를 검사하고 proof-access audit를 쓰지만, 반환한 object_name을 사용하는 service signer와 이미 발급한 URL은 이후 계정 Hold를 알지 못한다. `reviewerProofType`도 같은 authorize RPC를 호출한다. 인증 원본 bucket은 `verification-proofs`다.

**HOLD_COMPLETE 이후 시작하는 새 요청은 이전 URL을 포함한 어느 보호 원본 경로에서도 bytes를 얻을 수 없어야 한다.** `ADMIN_ACCESS_DENIED`는 새 관리자 인가 차단을 뜻하고 `HOLD_COMPLETE`는 기존 URL/전달/worker의 폐쇄 증거까지 확보한 상태다. 상태를 구분하여 미완료를 성공으로 표시하지 않는다. TTL 대기 또는 proxy 설치만으로 완료하지 않는다.

과거 다운로드된 사용자 장치의 파일/메모리는 회수할 수 없다. 인증 증빙과 침해 moderator의 진행 중 응답에는 Q&A public hide의 Policy B 예외를 자동 적용하지 않는다. 아래 보수적인 server-close fence를 선택하며, client receipt 완료를 증명했다고 하지 않는다.

## 대안 비교와 추천

| 대안 | old URL 폐쇄 가능성 | 원본 보존 | 이전 위험 | Provider 요구 / 결론 |
| --- | --- | --- | --- | --- |
| A. 기존 객체 유지 + Provider 차원의 객체/토큰별 강제 revocation | 모든 기존 단일/묶음 토큰과 direct URL·CDN에서 검증 시점마다 deny하거나 전체 폐쇄 acknowledgement를 제공해야 가능. 새 발급 중단/RLS 변경/JWT rotation 추정은 불충분 | 경로/객체 그대로 보존 가능 | copy 위험은 적지만 per-token 목록 누락·우회 origin·캐시·광범위 키 회전 영향 | 현재 저장소에 그 API/증거 없음. 원본을 남긴 채 모든 URL을 즉시 무효화하는 지원 여부 미확인. **선택하지 않음/PROVIDER_FEASIBILITY_BLOCKED** |
| B. 전용 private destination으로 copy/검증 + 모든 legacy origin 객체 폐쇄 + 인증 proxy | old object 자체를 retire하고 모든 노출 경로·캐시 폐쇄를 증명한 뒤 가능. 이후 URL을 발급하지 않아 Hold가 DB/permit 경계로 귀결 | logical proof/application ID와 내용/해시/크기/MIME/기한은 보존, 물리 복사본만 교체 | deadline race, copy 불일치, 이미 삭제된 proof 부활, 일부 version 누락, retire/purge 실패 | Storage copy/download/remove와 목록/노출 inventory, CDN invalidation의 충분한 증거 필요. **추천 선택**, 실제 폐쇄는 PF-03 미검증 |

B는 새 대상 bucket `verification-proof-vault`를 후보로 사용하되 Q&A bucket과 합치지 않는다. 원본 mapping과 전송 worker만 접근하며 일반 사용자·authenticated·관리자도 direct list/download/sign 불가다. Provider가 필요한 worker 자격 범위를 지원하지 않으면 광범위 service secret을 일반 앱에 노출하는 대신 별도 gateway/자격 범위를 다시 리뷰한다. 새 저장소 제품/인프라 추가는 E7/E8의 미승인 범위다.

[Supabase 다운로드 문서](https://supabase.com/docs/guides/storage/serving/downloads)는 private download/Signed URL 경로를 구별한다. [Smart CDN 문서](https://supabase.com/docs/guides/storage/cdn/smart-cdn)는 토큰 만료와 캐시 수명이 별개이며 객체 삭제에 따른 invalidation도 전파 지연이 있음을 설명한다. 따라서 문서나 한 지역의 HTTP404만으로 모든 edge 폐쇄를 증명하지 않는다. API remove 성공도 충분조건이 아니다. 실제 배포 topology에서 전역 invalidation의 의미 있는 acknowledgement 또는 모든 legacy origin/edge에 대한 강제 접근 폐쇄를 확보할 수 없으면 **HOLD_COMPLETE/Bootstrap 활성화를 차단**한다. 자동60초 대기로 통과시키지 않는다.

## 경계별 계약

| 경계 | 선택된 규칙 / 거부 |
| --- | --- |
| 기존 URL·서명 토큰 | URL 문자열/쿼리의 token을 로그에 저장하지 않는다. 모든 기존 issuance 방식(single/bulk/transform/anon/auth)과 접근 host/path를 inventory. 토큰 자체가 유효해도 retire된 객체에는 bytes가 없어야 함 |
| 기존 객체·경로 | old bucket/path와 해당되는 모든 노출 version을 폐쇄. 랜덤 old path 영구 재사용 금지; legacy proof row의 immutable object_name은 덮어쓰지 않고 별도 map/journal에 새 path 연결 |
| 새 전달 | opaque application/proof ID→검증된 user JWT→DB의 verification_reviewer+live MFA/Hold/epoch/resource 검사→일회 request permit→worker claim. 사용자에게 새 Signed URL·physical path·service credential을 반환하지 않음 |
| CDN | 새 proxy는 private,no-store,max-age=0/Pragma:no-cache/Expires:0/nosniff/no-referrer. shared cache에서 우회/보관 금지. old CDN cache는 별도 폐쇄 증거가 필요 |
| Direct Storage | anon/user/past JWT/다른 capability의 list/get/sign 모두 deny. 새 private source에 대해 browser URL이 존재해도 바이트 접근 불가. worker는 permit에서 얻은 고정 descriptor만 사용 |
| Range | 새 요청마다 인가. 최소 구현은 Range/If-Range를 허용하지 않고 인가 뒤416/no-store, 원본 bytes0. legacy endpoint의 range는 PF-03 공격 테스트에 포함 |
| Conditional | 새 proxy는 ETag/Last-Modified를 발급하지 않고 조건부 헤더를 무시한 새 인가+200 또는 deny. 304를 반환하지 않는다. old endpoint의 If-None-Match/If-Modified-Since에서 cached 원본 재사용 가능성을 별도 검사 |
| HEAD·query·redirect | HEAD도 인가 없이 크기/경로 노출하지 않음; 새 handler는 redirect 없음. 중복/알 수 없는 parameter·대상 교환 거부. 오류도 no-store |
| 보존/삭제 | copy는 기존 delete_by를 연장하지 않음. 이미 due/cancelled/withdrawn proof는 새 serving copy를 만들지 않고 cleanup으로 수렴. copy/전환 동안 deadline 도래 시 양쪽 삭제 대상으로 전환 |
| Q&A | public hide의 승인 Policy B 및 현재/history/child·old-path 불변 유지. `mode=moderator`에는 admin session/epoch permit을 적용, public fallback으로 hidden 내용 노출 금지 |

## Permit와 응답 완료 상태

`ISSUED → CLAIMED → PREPARING → HANDOFF_PENDING → RESPONSE_CLOSED`가 정상 수명이다. `ABORT_REQUESTED/ORPHANED`는 성공 terminal이 아니다. request permit 소비는 worker claim transaction, delivery permit은 서버 응답 종료까지 durable하게 active로 남는다. object bytes를 bounded buffer로 읽고 hash/MIME/size 검증 뒤 DB에서 현재 계정/epoch와 proof deadline·mapping을 다시 확인한다. 비동기 read/revalidation 뒤에는 동기 closed/abort flag를 검사한다.

DB permit의 started bit, JS stream enqueue, Route Handler 반환은 실제 전송 시작 증거가 아니다. 새 요청의 기준은 클라이언트가 각 HTTP 요청을 시작한 시점이며 Range 재개/새 conditional도 새 요청이다. 실제 첫 wire byte는 시험에서만 별도 측정한다. 보수적 구현에서는 전송 여부가 애매한 HANDOFF_PENDING도 응답 종료까지 active로 남겨 Hold 완료를 막는다.

Hold는 짧은 transaction에서 deny/epoch와 incident를 commit한 뒤 모든 account/root lock을 놓는다. 별도 coordinator가 worker에 abort를 알리고 상태를 수집한다. 준비 중 요청은 bytes0/deny. 이미 전달 중인 요청도 중단을 시도하고 server response close를 기다린다. 완료 전에 실제 전송이 시작되어 커널/네트워크에 넘긴 bytes는 뒤늦게 수신될 수 있다. 이를 새 요청 성공이나 클라이언트 수신 완료로 바꾸어 기록하지 않는다. 더 약한 전송 정책을 선택하려면 별도 정책 승인이 필요하다.

`finalizeHold(incident_id,expected_epoch,closure_generation)`은 새 짧은 transaction에서 다음을 모두 대조한다: deny가 여전히 유효, epoch 일치, 미종료 protected delivery0, pre-handoff 비동기 작업 fence, legacy object closure certificate, 전환 inventory 범위 일치, worker incarnation/egress closure. 종료 증거가 없는 timeout/worker crash는 **CLOSING/ORPHANED**로 유지한다. worker 재시작은 새 incarnation이며 구 worker에게 발급된 자격/egress가 폐쇄되었다는 control-plane 증거 없이 permit을 지우지 않는다.

Next `after`는 현재 Q&A 구현에서 server-close 근거로 쓰지만 proof 경계에도 동일 보장이 있는지는 PF-03에서 검사한다. worker kill/HTTP keep-alive/압축·중계/cache/abort/backpressure 환경에서 callback 유실과 늦은 continuation을 시험한다. server-close를 보장하지 못하면 다른 전송 runtime 도입을 자동 승인하지 않고 `SCOPE_REVIEW_REQUIRED`로 돌린다.

## 전환과 장애 계약

per-proof journal 상태는 `DISCOVERED → COPIED_VERIFIED → OLD_RETIRED → EDGE_CLOSED → READY`, 실패는 `COPY_FAILED/RETIRE_FAILED/CLOSURE_UNKNOWN/DELETE_DUE`다. `closure_generation`은 legacy inventory snapshot과 연결한다. READY만 delivery permit을 발급할 수 있다. 일반 DB permit 발급과 원본 네트워크 다운로드/삭제는 같은 transaction이 아니다.

새 URL 발급을 먼저 중단하고 **bootstrap 이전에 전체 legacy proof inventory를 전환·폐쇄**하는 순서를 선택한다. 과거 어느 관리자에게 무엇을 발급했는지 누락될 수 있으므로 특정 held 사용자의 access log만으로 전환 대상을 축소하지 않는다. 전환 중 새 업로드는 새 private flow 또는 읽기 금지 staging에 한정하고 old path/signature를 만들 수 없게 한다. 새 업로드·전환 watermark를 동결/대조하지 못하면 전체 폐쇄 완료 불가다.

copy 검증 전 old 객체 삭제 금지, 삭제 후 원상복귀를 이유로 old path 복원 금지. 후속 복구는 검증된 새 private copy의 mapping 수리 또는 원본 복구 불가 상태 처리다. 이미 삭제 기한에 도달한 원본을 backup으로 복구하지 않는다. retire/purge 실패는 관리 접근 deny·전환 재시도만 가능하고 READY/HOLD_COMPLETE로 표시하지 않는다. 자세한 checkpoint/rollback 절차는 별도 runbook을 따른다.

## R-03 수용·리뷰·운영 Gate

| 항목 | 필수 결과 |
| --- | --- |
| 기술 선택/차단 | B 추천, old-path+전체 edge 폐쇄 PF-03 미입증. PROVIDER_FEASIBILITY_BLOCKED 유지 |
| 신뢰/ACL | user JWT는 DB guard, worker는 일회 permit; 전환 worker와 delivery worker 분리. sign/list/direct DML/무권한 grant 거부 |
| 정상 | 유효 reviewer 새 request만 기한 내 정확한 bytes/hash. logical ID·history·D-05 기한 보존 |
| 실패/compromise | held/restricted/withdrawn/old epoch/다른 capability·resource·worker/used permit은 bytes0; legacy URL도 새 요청 deny |
| Race | copy/expiry/withdrawal, permit claim/Hold, read/revalidate/Hold, handoff/close, worker kill/orphan recovery 각각 barrier로 양순서 |
| 정확한 후보 | ExecPlan E1/E3/E7/E8/E9; 기존 signer/proof route/maintenance와 Q&A delivery, 신규 verification-delivery/전환 adapter. 현재 파일 생성 금지 |
| Assertion | raw network cache 비사용 새 요청의 상태·bytes/hash, warm/cold/다중 edge, Range/conditional/direct/bulk/transform, 전환 row counts와 deadline, server-close 시간선. expired URL 한 건 실패만으로 통과 금지 |
| 독립 evidence | version/topology/subject SHA, old URL fixture 생성시각/삭제·purge acknowledgement의 비밀 없는 참조, 전체 inventory coverage, HTTP 바이트 관측, worker 장애, Stage A Policy B 회귀 |
| Production | 실제 CDN/Storage의 폐쇄 범위·운영 제어권, deadline 여유·copy 공간/백업·키/worker 책임, 승인 release·전환 target·실제 실행 승인. local PASS는 hosted PASS 아님 |

F-01/R-03은 이 문서를 썼다는 이유로 CLOSE하지 않는다. 실제 환경의 폐쇄 증거를 얻을 수 없으면 기능/Bootstrap 활성화를 열지 않는다.
