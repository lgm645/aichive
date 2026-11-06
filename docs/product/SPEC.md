# AICHIVE product specification

## Approved follow-up — Issue #107

Users may save up to twenty named private timetables per semester, preserving the initial schedule as a default. The same editor is available within new-question composition, without navigating away from the question draft. Users explicitly approved up to three timetable attachments per question and a frozen copy at attachment time, retaining course data and display preferences independently of later original edits/deletion. This opens only structured timetable attachments within D-16, with the existing writer/archive/moderation contracts unchanged. Prepared copies are owner-private and expire after 24 hours; explicit question publication copies them atomically into Q&A-owned snapshots. Before the first answer, existing authorized question deletion also removes its attachments; later archive/hide/restore behavior is preserved.

## 2026-11-06 approved live timetable update — Issue #111

The weekly grid shows Monday through Friday by default and adds Saturday if the timetable includes a Saturday course. Sunday stays in the source course details. Course search and reopening a saved timetable check the latest official result for the configured semester and scope. Successful results are reused for one minute. Failed refreshes preserve the last successful data and label its date. Published question attachments preserve the original copy.

## 2026-11-05 approved timetable slice — Issue #105

The user approved storing the 2026 second-semester course catalog and adding a 시간표 tab alongside notices and Q&A, including section search, selection, a weekly view and private save/reopen. Year/term keys support future regular and seasonal semesters. The user explicitly confirmed school permission for hackathon course collection. This opens D-14 and D-15 only for this slice. Public sharing and D-16 Q&A attachment remain deferred.

Stored course fields are public course code/name, instructor, department/category and hierarchy membership, grade, credits, actual meeting times and room, lecture/practice hours, enrollment/capacity, remarks and source ordering. Course snapshots record semester, source, import date and coverage. Search follows the school hierarchy and Everytime-style keyword, sort, time, grade, category and credit controls. Only five school-backed sorts are shown; competition uses the school enrollment/capacity snapshot. The full section code, including the suffix after '-', identifies a timetable selection. Active signed-in accounts may save one private timetable per semester. Saves derive the owner from the verified identity, detect conflicting versions and preserve edits on failure. Guests may search and preview. Withdrawal removes the private timetable. See [Task #105](../../harness/tasks/105-timetable.md) for acceptance and release verification.

The approved presentation refinement merges continuous or overlapping meetings of the same full section/day into one visual block while preserving source meetings. Users choose among six block fields (four visible by default, at least one retained) and 10–20px text (12px default). Browser-local appearance settings and color seed are separate from server-owned timetable selections. Forty-eight readable pastel colors and reshuffling apply only to course blocks as a user-approved data-encoding exception; global brand/status/control colors and typography remain unchanged. Ratings and saved-count sorts and their explanatory text are removed.

## CURRENT HUMAN APPROVAL — HTTP in-flight policy B (2026-10-12)

Issue #25's top human approval was reread on resume at local/actual remote56558b5f43a95880026d21a322146fc3ddd7e7d3, base7a4d4604b58d29c3fe44b7fdf166d51af0c5d64c. An image transfer actually started before hide may finish after complete/hidden; waiting for all bytes to reach the client is no longer required. DB admission alone is not actual transfer start. An admitted/prepared request must revalidate before handoff or keep hide closing/waiting until safely resolved. No stale permit may begin a new response after completed hide. New requests during closing/hidden deny. This is the highest-priority concurrency policy and supersedes older strict transport-completion requirements/STOPs below, without changing their historical observations.

The prior SO_RCVBUF4096/FIONREAD4696393-byte observation remains a FAIL of its original strict criterion, never rewritten as PASS or as browser-cache risk. New policy B observations are recorded separately. The18 historical warmed browser-cache FAILs retain the separately approved device-copy residual-risk disposition. Current/history/child protection, old Signed URL fresh-origin denial, private vault and server authorization, explicit moderator capability, no-store, exact byte/logical-ID/history preservation and permanent old-path nonreuse remain mandatory. PG-1–PG-3/PG-5–PG-6 are unchanged. All001–038 SQL and existing hashes are immutable; additional SQL starts039. No production/notice_all access, independent review, PR, merge, Issue close, branch deletion or deployment is authorized.

Retain Next.js. A conservative durable permit fences all pre-start, handed-off/possibly-started and unconfirmed responses until the server response closes; there is no early release based on a DB "started" bit. Next after(callback) is server-close evidence, not client-receipt evidence. A second service-only check after the private download rejects a newly closing target before response handoff; if hide follows that check, the still-active permit prevents completion until the server closes. A synchronous closed/abort guard invalidates any suspended download before permit release. Worker/finish failure remains unresolved indefinitely until proven worker stop and scoped recovery. An external transport server is not required by this plan.

Fresh actual HTTP/PostgreSQL tests must establish A started transfer/new denial, B admission-before-start/hide, C closing, D hidden, E disconnect, F worker failure, G hide/restore/version/capability and H old Signed URL fresh denial. Continue remaining AC-1–AC-10 only after those security gates; unobserved checks are NOT_RUN. Stop at ready-for-review only after all acceptance gates, exact code/final HEAD CI and clean remote checkpoint; a new significant security/architecture issue still requires concrete evidence/proposal and STOP.

## 현재 승인 — Issue #25 forward038 보안 수정 (2026-10-11)

사람이 ExecPlan의 “Concrete forward repair proposal — 038+ only”를 명시적으로 승인했다.001–037 SQL과 기존 해시는 보존하고038+에서 수정한다. 모든 현재·과거 revision·하위 답변 근거의 소유관계와 Vault 매핑, SHA-256·크기·MIME 검증, 이전 객체·노출 버전 폐쇄, 완료된 journal, 경로 재사용 방지, 진행 중 일반 응답 종료, 관리자 권한·예상 버전이 모두 충족되어야 숨김을 완료한다. 미완료 시 closing/waiting을 유지하고 관리자에게 이전 이미지 경로 폐쇄 미완료를 명확히 표시한다. 단순 만료시간이나 실패 무시로 성공 처리하지 않는다.

과거 미완료 전환 보안 STOP은 승인 전 기록으로 보존한다. 이번 승인은 수정 구현을 허용하며 기존 실제 FAIL을 PASS로 바꾸지 않는다. PG-4 B의 장치 캐시 잔여 위험과 서버·Storage 새 접근 실패는 구분한다. 수정 후 실제 격리 Storage·HTTP 동시성 및 나머지 AC-1~AC-10을 검증하고 ready-for-review에서 STOP한다. 새 중요한 보안 문제는 다시 STOP하며 Production·notice_all·독립 리뷰·PR·merge·Issue 종료·브랜치 삭제는 승인되지 않았다.

## 과거 Issue #25 보안 STOP — 진행 중 HTTP 전송 (2026-10-11)

승인된038은 미완료 Storage 전환의 숨김 완료를 막으며 실제 단계별 검증을 통과했다. 이후 Production HTTP 동시성 검증에서 새로운 실패가 관측됐다. 수신 TCP 버퍼를4096 bytes로 제한한 합성 이미지 요청에서, 아직 수신 가능한 데이터가4096 bytes뿐인데 일반 응답 permit이0으로 감소하고 숨김이complete/hidden으로 완료됐다. 그 후 수신을 재개하면 원본4696393 bytes 전체가 동일 해시로 전달됐다. 브라우저 캐시를 사용하지 않았다. 이는 현재 응답 종료 증명이 충분하지 않음을 보이며 B의 장치 캐시 예외로 분류하지 않는다.

AC-5는 FAIL이다. 새 중대한 보안 문제의 STOP 지시에 따라 추가 기능 구현을 중단하고 [ExecPlan](../exec-plans/25-qna-report-moderation.md)에 전송 완료를 실제로 확인하는 서버 구조 보완 제안을 기록한다. Next after 콜백만으로 전송 종료를 증명하지 않으며 정책 완화·독립 리뷰·PR·배포는 수행하지 않는다. 기존 승인·실패·038 수정 결과를 모두 보존한다.

## 과거 Issue #25 구현 보안 STOP — 미완료 전환 (2026-10-11)

격리 Supabase의 실제 검증에서 이전 이미지 전환이 blocked/retire_failed인 상태인데도 숨김이 complete/hidden으로 완료되고, 이전 Signed URL의 새로운 원본 요청이 HTTP200과 동일 이미지 bytes를 반환했다. 이는 B안의 장치 캐시 예외에 포함되지 않는 서버·Storage 실패이며 AC-5는 FAIL이다. 승인된 정책을 완화하지 않으며 새 중대한 보안 문제의 STOP 지시에 따라 구현을 중단한다. 과거 18건 Edge 캐시 FAIL과 기존 승인 이력은 유지한다.

수정 제안은 이미 적용한035–037을 보존하고038+에서 모든 현재·과거·하위 답변 이미지의 검증된 Vault 준비, 이전 물리 경로 폐쇄/재사용 금지와 진행 중인 일반 응답 종료를 숨김 완료의 필수조건으로 함께 검사하는 것이다. 전환 미완료 시 closing/waiting 상태로 남기고 UI에도 Storage 접근 차단 미완료를 정확히 알린다. 제안은 미구현·미검증이며 [ExecPlan](../exec-plans/25-qna-report-moderation.md)과 [Evidence](../../harness/evidence/25-qna-report-moderation.md)에 구체적인 수정안과 실제 실패를 기록한다. ready-for-review 상태가 아니다.

## 현재 적용하는 인간 승인 — Issue #25 PG-4 B (2026-10-11)

사람이 PG-4의 B안을 명시적으로 승인하여 Issue #25 구현을 계속하도록 했다. 이미 사용자 장치로 전달된 bytes인 기존 브라우저 캐시·다운로드 파일·스크린샷·로컬 메모리는 즉시 회수할 수 없는 잔여 위험으로 받아들이며, 그 범위만 새로운 접근 차단 요구에서 제외한다. 과거의 18회 Edge 캐시 재사용 관측은 당시 엄격한 캐시 조건의 FAIL로 그대로 보존한다. 이 승인은 해당 bytes를 기술적으로 회수했다거나 그 검증이 PASS로 바뀌었다는 의미가 아니다.

현재 AC-5는 숨김 완료 후 AICHIVE 서버·Storage·해당되는 통제 가능한 CDN에서 일반 사용자에게 원본 bytes를 **새로 전달하지 않는 것**을 요구한다. 기존 Anonymous/Authenticated/Bulk Signed URL도 fresh network 요청에서는 원본을 반환하지 않아야 하며, 일반 Storage 목록·다운로드·서명과 클라이언트에 보이는 Signed URL은 허용하지 않는다. 모든 현재·과거 revision·상위 질문/하위 답변·근거 이미지의 공개 상태·소유 관계·권한 검증과 숨김 완료 후 오래된 권한 판단으로 새 bytes를 반환하지 않는 엄격한 응답 동시성 조건은 유지한다. 권한 있는 qna_moderator의 별도 경로와 다른 관리자 capability의 접근 금지 역시 유지한다.

향후 이미지 응답은 `Cache-Control: private, no-store, max-age=0`, `Pragma: no-cache`, `Expires: 0`, `X-Content-Type-Options: nosniff`를 제공한다. 해당되는 통제 가능한 CDN의 invalidation/동작은 실제 환경에서 검증하며, 로컬 구성만으로 hosted CDN 검증을 PASS로 주장하지 않는다. 영구적인 이전 경로 재사용 금지, byte/ID/이력 보존, 안전한 전환·복구와 나머지 AC-1~AC-10은 그대로 요구한다. 만료 대기나 새로운 서명 발급 차단만으로 fresh network 차단을 대체하지 않는다. 이 B 승인만이 아래의 이전 엄격한 장치 캐시 조건과 승인 대기를 대체하며 PG-1/PG-2/PG-3/PG-5/PG-6, 제한된 Vault/서버 Adapter/전환 범위와 Production 금지는 유지한다. 정책 승인만으로 새 기능 검증·완료·리뷰·배포를 주장하지 않는다.

이 문서는 승인된 제품 행동과 우선순위의 정식 기록이다. 대상 사용자와 우선순위는 2026-10-02 승인 내용이며, D-01~D-07은 2026-10-03 승인 정책과 D-05/D-06 정정을 보존하며, 2026-10-06 사람이 제공한 상세 정책과 두 보완사항을 함께 기록한다. 보완사항은 30일 미처리 인증 신청의 만료·미인증 복귀·증빙 삭제·재신청, 그리고 탈퇴 후 공개 attribution이 남은 닉네임의 reservation이다. 각 D-01~D-07의 핵심 요약과 승인된 상세 정책을 함께 적용하며 기존 승인 의미를 약화시키지 않는다. D-08~D-13 및 D-17은 2026-10-06 추가 승인 원문을 구조화한 **HUMAN_APPROVED** 정책이며, D-14~D-16은 첫 MVP 밖으로 명시적으로 미룬 **DEFERRED** 결정이다. 전체 열일곱 결정 그룹 중 HUMAN_APPROVED는 열네 개, DEFERRED는 세 개이며 UNDECIDED 그룹은 없다. Product Spec은 PR #4를 통해 main에 squash merge되었고 Issue #3는 CLOSED(completed)이다. 이 문서는 canonical product policy이며, 정책 승인과 Issue 완료는 기능 구현 승인·완료 또는 release/deployment를 뜻하지 않는다.

추가로 2026-10-06 사람이 승인한 두 보완사항을 기록한다. D-04는 회원의 현재 인증 상태와 개별 인증 신청의 처리 상태를 별도 축으로 명확히 구분하며, D-09는 정상 평가자의 탈퇴 후에도 해당 revision의 평가·집계·기존 평가 시점을 보존한다. 기존 상세 정책과 결정 상태는 유지하며 exact DB enum/schema나 탈퇴 후 개인정보 연결·보존 구현은 확정하지 않는다.

2026-10-10 Issue #21 구현 전 사람이 승인한 정책 변경: 첫 답변 등록 이후 질문의 일반 수정·삭제를 금지한다. 답변은 채택·평가 이후에도 수정할 수 있으며, 실제 저장 내용이 변경되면 오타·표현 수정도 새 revision으로 기록하고 새 revision의 평가를 0부터 시작한다. 정규화 후 동일한 내용의 재저장은 revision과 평가를 유지한다. 이전 내용·근거·평가는 공개 revision history에 보존하고 새 평가는 현재 revision에만 허용한다. 채택은 유지하며 채택 당시 revision과 이후 변경 표시를 보존한다. 아래 D-07~D-11의 관련 문구는 이 승인으로 대체되었으며, D-09 기능 구현 자체는 Issue #21의 범위가 아니다.

2026-10-11 Issue #25 구현 전 사람이 최종 승인한 PG-1~PG-6을 D-06/D-07/D-17에 기록한다. 신고는 로그인·이메일 소유 확인·활성 계정·운영상 제한 없음의 네 조건을 충족하면 허용하며 학생/member verification과 프로필 완료를 필수조건으로 두지 않는다. 일반 Q&A 작성·채택·평가 권한은 그대로 유지한다. 자기 콘텐츠 신고, 중복 사건·보충·제한·상태 정책, 작성자의 앱 내 재검토 경로와 최소 정보 공개를 승인했다. 숨김은 현재·과거 내용, 연결 답변과 근거 이미지의 모든 일반 공개 경로를 차단하는 조건부 승인이다. 실제 Supabase Storage에서 숨김 전에 발급한 Signed URL의 숨김 후 접근을 검증해야 하며, 접근이 유지되면 해결 전 AC-5 PASS 판정은 금지한다. 추가 아키텍처·권한·Storage 구조 변경이 필요하면 구체적인 해결안을 제시하고 승인을 위해 STOP한다. 이 정책 승인만으로 기능 구현·검증·독립 리뷰·PR·merge·Issue 종료·배포를 완료하거나 승인한 것으로 보지 않는다.

같은 날 실제 Storage의 기존 Signed URL 접근 유지가 관측된 뒤 사람이 Issue #25의 Concrete Storage Closure Proposal을 조건부 승인했다. 승인 범위는 Q&A 전용 Private Evidence Vault, 제한된 서버 이미지 읽기 Adapter/HTTP Proxy, 모든 현재·과거 근거 이미지의 안전한 물리 경로 전환과 기존 URL 차단이다. 이전 아키텍처 승인 대기는 이 추가 승인으로 해소하지만 실제 즉시 URL·캐시 차단과 권한 판단/응답 동시성 안전성을 입증해야 한다. Production 객체 이동·Bucket 변경·DB migration·배포는 허용하지 않으며 전환·복구 계획은 문서로만 작성한다. 아래 추가 승인 조건과 기존 PG-1~PG-6을 함께 적용한다.

실제 main/배포 기능은 [PROJECT_STATE](../PROJECT_STATE.md), 작업 범위와 다음 행동은 [Issue #3 Task Contract](../../harness/tasks/3-mvp-product-spec.md), 관측한 검증 결과는 [evidence](../../harness/evidence/3-mvp-product-spec.md)가 소유한다. 과거 handoff, 이전 예시, 승인되지 않은 기본값은 제품 정책의 근거로 사용하지 않는다.

## 대상 사용자와 기존 승인 우선순위

주요 대상은 경북대학교 인공지능전공 신입생이고, 기존 재학생과 답변·정보 기여에 참여하는 선배도 대상 사용자다. 관련 대학 정보를 찾고 구성원에게 유용한 답변을 얻도록 돕는다. 주요·보조 대상 구분은 기능 권한 등급이 아니며, 신입생과 재학생은 모두 일반 사용자다.

| 우선순위 | 승인 범위 |
| --- | --- |
| P0 | Auth/Profile; 개인화 공지; 출처 registry/구독/요청; Q&A; 답변 채택/도움됨; 최소 관리자; authorization/RLS/security |
| P1 | 정보 유효성/변경 상태; 시간표; Q&A 시간표 첨부 |
| P2 | 유사 질문 지원; 태그 지원; 알림/PWA; 추가 기여 기능 |

우선순위는 출시 포함 여부나 구현 상태를 자동으로 정하지 않는다. 첫 MVP 출시 경계는 D-01을 따른다.

## D-01 — 첫 MVP 출시 범위

상태: **HUMAN_APPROVED**.

첫 MVP는 승인된 P0 전체와 P1의 정보 유효성/변경 상태 기능의 MVP 버전을 포함한다.

| 첫 MVP 포함 기능 | 범위 |
| --- | --- |
| Auth/Profile 및 회원·학생 인증 | 가입/로그인, 프로필, 인증에 필요한 최소 흐름 |
| 개인화 공지 | 관심 출처 선택, 개인화 피드, 출처 구독 관리 |
| 신규 공지 출처 | 사용자 요청과 관리자 승인 |
| Q&A | 검색·열람·작성, 다중 답변, 답변 유형/근거 표시 |
| 커뮤니티 상호작용 | 답변 채택, 도움됨, 정보 상태 제보 |
| 운영과 보안 | 최소 관리자 기능, 사용자/콘텐츠 authorization, RLS 및 기본 보안 |
| 정보 유효성/변경 상태 | 현재도 유효한지 또는 달라졌는지를 사용자가 표현하고 관찰 시점을 기록하는 MVP 기능 |

신입생과 재학생은 권한이 허용되는 경우 모두 공지 출처 선택·개인화 공지, 기존 Q&A 검색·열람, 질문·답변 작성, 자신의 질문의 답변 채택, 도움됨, 정보 상태 제보, 프로필·구독 관리를 사용할 수 있다. 제한 기준은 학년이 아니라 로그인, 회원 인증, 콘텐츠 소유권, 계정 제한 상태, 관리자 권한이다.

정보 유효성 기능은 정보의 진위를 자동 판단하거나 오래된 콘텐츠를 자동 삭제하지 않는다. 구체적인 반응 종류, 상태 전환, 관리자 확인 방식은 **HUMAN_APPROVED인 D-09**를 따른다.

개인 시간표, 시간표 공유, Q&A 시간표 snapshot은 첫 MVP 출시 필수요건에서 명시적으로 유예한다. 기능을 폐기하지 않으며, 허용되고 지속 가능한 course-data source/input 방식이 확인된 뒤 별도 task로 다룬다. 대학 API, dataset 또는 scraping 허가가 있다고 가정하지 않는다.

P2의 유사 질문 지원, AI 기반 태그 지원, 알림/PWA, 추가 기여·리워드 기능은 첫 MVP 출시 요건에서 제외한다.

최소 성공 사용자 흐름은 다음과 같다.

1. 회원가입/로그인
2. 프로필 설정 및 필요한 경우 회원 인증
3. 관심 공지 출처 선택
4. 개인화 공지 확인
5. Q&A 검색/열람
6. 필요한 경우 질문 작성
7. 다른 구성원의 답변
8. 답변의 근거 성격과 정보 상태 확인
9. 채택/도움됨/정보 상태 제보 등의 상호작용

관리자는 최소한 회원 인증, source request, Q&A moderation, 정보 상태 관리에 필요한 작업을 수행할 수 있어야 한다. 이 출시 요구사항과 별도로 승인된 D-13/D-17의 세부 정책을 따른다.

### 승인된 상세 정책 (2026-10-06)

목적: AICHIVE의 첫 번째 실제 MVP에서 반드시 제공할 제품 기능과 명시적으로 이후로 미룰 기능을 구분한다.

AICHIVE는 경북대학교 전자공학부 인공지능전공 구성원을 주요 대상으로 하는 맞춤형 공지 + Q&A 지식 아카이브 서비스다.

핵심 사용자는:

- 인공지능전공 신입생
- 현재 인공지능전공 재학생

이다.

신입생과 재학생을 서로 다른 일반 사용자 role로 나누지 않는다.

즉:

- 신입생이라고 기능을 더 적게 주는 구조 X
- 선배라고 일반 사용자보다 자동으로 더 많은 권한을 주는 구조 X

일반 사용자 권한은 기본적으로 다음 요소를 기준으로 결정한다.

- 로그인 여부
- member/student verification 여부
- 해당 resource의 소유관계
- 운영상 restriction 상태
- 명시적인 admin capability

학번/학년/선후배 여부 자체가 일반 서비스 권한을 결정하지 않는다.

#### 첫 MVP에 포함되는 핵심 영역

첫 MVP에는 다음을 포함한다.

1. Auth / Account / Profile
2. 최소한의 회원·학생 인증
3. 개인화 공지
4. 공지 출처 구독
5. 지원 출처 탐색
6. 새 출처 요청
7. Q&A 검색/열람
8. 질문 작성
9. 답변 작성
10. 한 질문에 여러 답변 허용
11. 답변 유형 및 근거 표시
12. 질문자 채택
13. 답변 전체 도움 평가
14. 정보 유효성/정확성 평가 및 변경상태
15. 신고 / moderation
16. 최소 관리자 기능
17. server-side authorization / RLS 등 기본 보안 경계

D-08~D-13 및 D-17에서 HUMAN_APPROVED된 세부 정책은 이 D-01의 first-MVP boundary를 구체화하는 정책으로 연결한다.

#### 회원 인증

첫 MVP에서는:

- 이메일 기반 계정
- 이메일 소유 확인
- 인공지능전공 구성원 여부 verification

을 구분한다.

`이메일 인증` ≠ `학생/member 인증`

이다.

구체적인 verification 정책은 D-04/D-05에 따른다.

#### 공지

첫 MVP에서는:

- 사용자가 지원되는 출처를 구독
- 구독 출처의 공지를 `내 공지`에서 확인
- 지원되는 모든 공개 공지를 `전체 공지`에서 탐색
- 지원되지 않는 출처를 인증 회원이 요청

할 수 있다.

세부사항은 D-12/D-13을 따른다.

#### Q&A

첫 MVP에서는:

- 공개 질문 검색/열람
- 공개 답변 검색/열람
- 인증 회원의 질문 작성
- 인증 회원의 답변 작성
- 한 질문에 여러 답변
- 한 사용자가 같은 질문에 여러 답변 작성 가능
- 질문자가 자기 질문에 직접 답변 가능
- 답변 유형/근거 표시
- 질문자 채택
- 답변 전체 도움 평가
- 정보 유효성/정확성 평가
- 신고/moderation

을 포함한다.

세부 lifecycle은 D-07~D-11을 따른다.

#### 정보 유효성 / 변경상태

첫 MVP는 단순 게시판으로 끝내지 않고 “과거 정보는 보존하되 지금도 유효한지 판단할 수 있는 아카이브”를 지향한다.

따라서:

- 정보가 오래되었다고 자동 삭제하지 않는다.
- AICHIVE가 알고리즘만으로 진실/거짓을 자동 판정하지 않는다.
- 사용자 평가와 과거 revision을 이용해 정보 변화 이력을 보존한다.

구체적인 반응 종류와 revision 관계는 HUMAN_APPROVED D-09를 따른다.

#### 최소 사용자 journey

첫 MVP의 대표 흐름은 개념적으로 다음을 지원해야 한다.

회원가입/로그인 → profile → member/student verification → 공지 출처 확인/구독 → 내 공지 열람 → 전체 공지 탐색 → Q&A 검색/열람 → 질문 작성 → 답변 작성 → 답변 근거/유형 확인 → 정보상태 확인 → 질문자 채택/도움 평가 → 필요한 경우 신고

모든 사용자가 반드시 이 순서를 따라야 한다는 의미는 아니며, 제품의 핵심 기능이 서로 연결되는 대표 journey다.

#### 최소 관리자 기능

첫 MVP에는 운영이 가능한 최소한의 admin 기능이 필요하다.

최소 영역:

- verification 심사
- 출처 요청 처리
- 출처 상태 관리
- Q&A 신고/moderation
- 필요한 정보상태 관리
- 회원 제한

구체적인 admin capability 및 accountability는 D-17을 따른다.

#### 첫 MVP에서 명시적으로 제외/Deferred

다음은 첫 MVP에 포함하지 않는다.

- 개인 시간표
- 개인 시간표 저장/불러오기
- 시간표 공유
- Q&A 시간표 snapshot
- 시간표 기반 추가 기능

이는 기능을 폐기한다는 뜻이 아니다.

시간표 기능은 향후:

- 허용 가능한 교과목 데이터 출처
- 개인정보
- 공유정책
- Q&A 공개와 시간표 공개의 관계

등을 별도로 결정한 뒤 구현한다.

따라서 D-14~D-16은 `UNDECIDED`가 아니라 명시적으로 `DEFERRED` 상태다.

#### 기타 후순위 기능

첫 MVP 핵심에서 제외되는 후순위 예:

- AI 기반 유사 질문 탐지
- AI 태그 지원
- notification / PWA 고도화
- contribution/reward system
- 기타 비핵심 gamification

이러한 기능이 Product Vision에서 영구 폐기된다는 의미는 아니다.

## D-02 — 인증과 계정 수명주기

상태: **HUMAN_APPROVED**.

첫 MVP의 기본 로그인 수단은 이메일 주소와 비밀번호다. 회원가입 시 이메일 소유 확인을 요구하며 학교 이메일을 필수로 강제하지 않는다. 유효한 이메일을 가진 사용자는 계정을 만들 수 있지만 계정 생성만으로 인증 회원이 되지 않는다. 소셜 로그인은 첫 MVP 필수요건에서 제외한다.

이메일 인증은 해당 이메일을 사용할 수 있다는 확인이고, 회원 인증은 AICHIVE 대상 구성원임을 확인하는 별도 절차다. 기본 흐름은 `계정 생성 → 이메일 확인 → 미인증 회원 → 별도 회원 인증 → 인증 회원`이다.

비밀번호 분실 시 가입 이메일로 재설정할 수 있다. 가입 이메일에 더 이상 접근할 수 없는 경우 자동 계정 복구는 첫 MVP에서 제공하지 않는다. 관리자는 사용자의 기존 비밀번호를 열람하거나 사용자 대신 임의 비밀번호를 설정하지 않는다.

정상 로그인 후 일정 기간 로그인 상태를 유지할 수 있으며 사용자는 언제든 명시적으로 로그아웃할 수 있어야 한다. 구체적인 session/token 만료 방식은 후속 Auth 기술 설계에서 결정한다.

사용자는 직접 회원 탈퇴를 요청할 수 있다. 탈퇴 시 로그인과 신규 계정 활동이 불가능해지고 기존 인증 세션을 종료한다. 기존 Q&A는 자동 삭제하지 않고 D-07을 따르며, 인증자료·개인정보 보존은 D-05를 따른다.

제품 개념상 최소 계정 상태는 **미인증, 인증됨, 제한됨, 탈퇴됨**이다. 개별 인증 신청의 심사 중·승인됨·거절됨·만료됨·신청자 취소됨과 회원의 현재 verification 상태는 D-04에서 별도 축으로 구분한다. 운영상 제한도 verification과 별도 축이며 D-06/D-17을 따른다.

### 승인된 상세 정책 (2026-10-06)

목적: 사용자가 어떻게 계정을 만들고, 로그인하고, 계정 접근을 복구하고, 탈퇴하는지에 대한 첫 MVP 정책을 정한다.

#### 첫 MVP 로그인 방식

첫 MVP의 기본 authentication 방식은:

- 이메일
- 비밀번호

이다.

Social login:

- Google
- Kakao
- Naver

등은 첫 MVP 필수사항으로 두지 않는다.

후속 기능으로 확장 가능하다.

#### 이메일 소유 확인

가입한 이메일 주소의 실제 소유권 확인을 요구한다.

그러나: `이메일 소유 확인` 과 `인공지능전공 구성원 verification` 은 별개의 개념이다.

일반 이메일 주소로도 계정을 만들 수 있다.

학교 이메일만 가입 가능한 구조로 제한하지 않는다.

예: 개인 Gmail 등 유효한 이메일로 계정 생성 가능.

그 이메일의 소유권을 확인했다고 해서: `인공지능전공 학생 인증 완료` 가 되는 것은 아니다.

#### 비밀번호 복구

비밀번호를 잊은 경우: 회원가입에 사용한 이메일을 이용해 password reset 흐름을 제공한다.

첫 MVP에서: 사용자가 가입 이메일 자체에 더 이상 접근할 수 없는 경우 관리자가 임의로 계정을 복구해주는 자동/별도 recovery 체계를 만들지 않는다.

즉: 가입 이메일 접근 상실 → 첫 MVP에서는 자동 account recovery 보장하지 않음

#### 관리자의 비밀번호 접근

관리자는:

- 사용자의 기존 비밀번호를 볼 수 없어야 한다.
- 사용자의 기존 비밀번호를 알 수 있다는 전제를 두지 않는다.
- 사용자의 비밀번호를 관리자 마음대로 임의 값으로 설정하는 것을 일반 운영 기능으로 제공하지 않는다.

password reset은 정상적인 계정 복구 흐름을 사용한다.

#### 세션

로그인 세션은 일반적인 서비스 사용에 충분하도록 유지되어야 하며, 사용자는 명시적으로 logout할 수 있어야 한다.

다만:

- exact token lifetime
- refresh-token architecture
- provider-specific session mechanism

등은 Product Spec에서 고정하지 않는다.

후속 technical design 영역이다.

#### 개념적인 account state

계정 수준에서는 최소한 다음 개념을 구분한다.

- unverified
- verified
- restricted
- withdrawn

여기서 account/service state와 D-04의 verification application state는 완전히 같은 state machine이 아니다.

예: 사용자가 member verification은 완료했지만 운영상 활동 제한을 받을 수 있다.

verified + restricted 같은 개념적 조합이 가능할 수 있다.

구체적인 데이터 모델은 후속 기술 설계에서 정한다.

#### 회원 탈퇴

사용자는 자신의 계정을 탈퇴할 수 있어야 한다.

탈퇴 후:

- 새로운 로그인 불가
- 새로운 서비스 활동 불가
- 기존 active session은 무효화되어야 함

구체적인 session invalidation implementation은 technical design 영역이다.

#### 탈퇴와 Q&A

탈퇴했다고 기존 공개 Q&A를 전부 삭제하지 않는다.

질문/답변 retention 및 attribution은 D-07을 따른다.

#### 탈퇴와 verification data

raw verification proof 및 최소 verification audit data의 삭제/보존은 D-05를 따른다.

#### 탈퇴와 nickname

탈퇴 후 공개 Q&A에 attribution이 남는 경우의 nickname retention/reuse는 D-03/D-07 HUMAN_APPROVED 보완정책을 따른다.

즉 단순히 계정이 withdrawn 상태가 되었다고 해서 공개 history에 필요한 attribution을 즉시 다른 사용자에게 재할당하지 않는다.

## D-03 — 프로필과 공개 신원

상태: **HUMAN_APPROVED**.

공개 커뮤니티 신원은 닉네임을 중심으로 한다. 닉네임은 필수이며 활성 계정이 사용하는 닉네임과 탈퇴 후 공개 attribution에 보존된 reserved 닉네임 모두와 중복되지 않아야 한다. 변경할 수 있지만 지나치게 빈번한 변경은 제한한다. 재변경 제한 기간은 후속 세부 설계에서 확정할 수 있으며 이 문서에서 임의의 기간을 정하지 않는다.

| 정보 | 공개·수집 정책 |
| --- | --- |
| 인증 회원의 표시 신원 | `학번대 · 닉네임`; 예: `26학번 · 감자도리` |
| 학번대 | 인증된 학번대만 신뢰 가능한 학번 정보로 표시한다. 미인증 사용자의 임의 입력을 인증된 정보처럼 표시하지 않는다. |
| 미인증 사용자의 표시 | 인증 상태가 구분되어야 한다. 예: `미인증 · 닉네임` |
| 가입 이메일 | 인증/복구용 비공개 정보이며 일반 프로필에 공개하지 않는다. |
| 실명·전체 학번 | 일반 프로필 목적으로 요구하지 않으며 전체 학번은 공개하지 않는다. 실명은 일반 공개 프로필에서 요구하거나 표시하지 않는다. 인증에 필요한 경우에도 일반 프로필과 분리하고 D-05를 따른다. |
| 프로필 사진·자기소개 등 | 핵심 기능에 필요하지 않은 부가 정보는 첫 MVP 필수요건이 아니다. |

첫 MVP는 일반적인 완전 익명 게시를 제공하지 않는다. 학번대 등 프로필 정보는 공지 출처 추천 등에 활용할 수 있지만, 프로필 변경만으로 기존 구독을 임의 변경하지 않는다. 구체적인 구독 정책은 **HUMAN_APPROVED인 D-12**를 따른다.

### 승인된 상세 정책 (2026-10-06)

목적: AICHIVE에서 사용자가 다른 사용자에게 어떤 identity로 보이며, 어떤 profile 정보가 공개/비공개인지 정한다.

#### 공개 identity 기본

공개 사용자 identity는 `닉네임` 중심으로 한다.

실명 중심 커뮤니티로 만들지 않는다.

닉네임:

- 필수
- 일반 public identity의 핵심
- uniqueness 필요

#### 인증회원 표시

인증 완료 회원은 공개 Q&A에서 개념적으로:

`26학번 · 감자도리`

처럼:

- verified cohort / 입학년도 정보
- nickname

을 함께 표시할 수 있다.

여기서 학번대/cohort는 D-04에서 verification된 값을 사용해야 한다.

사용자가 임의로 적어놓은 profile 값만으로 신뢰된 cohort 표시를 만들면 안 된다.

#### 미인증 회원 표시

미인증 사용자가 공개되는 영역에서 identity가 필요한 경우 인증회원과 혼동되지 않게 구분한다.

예: `미인증 · 감자도리`

정확한 visual styling은 UX 단계에서 정할 수 있다.

#### 실명/학번/이메일

다음 정보는 일반 public profile identity로 사용하지 않는다.

- 이메일 주소
- 실명
- 전체 학번
- verification 원본에 포함된 불필요한 개인정보

특히: `26학번` 같은 cohort 표시와 `2026123456` 같은 전체 학번 공개는 완전히 다르다.

전체 학번은 일반 profile/public Q&A에 노출하지 않는다.

#### profile photo / 자기소개

profile photo, 자기소개 등은 첫 MVP 핵심 필수사항으로 두지 않는다.

후속 확장 가능하다.

#### 일반 익명 게시

첫 MVP에서 일반적인 완전 익명 질문/답변 기능을 제공하지 않는다.

Q&A identity는 D-06/D-07의 권한과 profile identity를 따른다.

#### nickname 변경

사용자는 자신의 nickname을 변경할 수 있다.

다만 지나치게 빈번한 변경은 제한할 수 있다.

중요: 정확한 변경 주기:

- 7일
- 30일
- 90일

등을 이번 Product Spec에서 임의로 고정하지 않는다.

“과도하게 빈번한 변경을 제한한다”는 정책 방향까지만 승인된 상태다.

#### nickname uniqueness

nickname은 일반적으로 중복되지 않아야 한다.

HUMAN_APPROVED 보완: nickname uniqueness는 단순히 현재 active account 사이에서만 검사하지 않는다.

다음 두 범위를 포함한다.

1. 현재 활성 계정이 사용 중인 nickname
2. 탈퇴했지만 공개 Q&A 등의 attribution에 nickname이 보존되어 있는 과거 사용자의 reserved nickname

예:

과거: `26학번 · 감자도리 · 탈퇴됨`

이 public archive에 남아 있다면 신규 사용자가 다시 `감자도리`라는 nickname을 사용할 수 없다.

목적: 과거 작성자와 현재 사용자가 동일 nickname으로 표시되어 같은 사람처럼 오인되는 것을 방지한다.

#### nickname reservation이 필요한 경우

탈퇴 사용자가 공개적으로 보존되는:

- 질문
- 답변

등의 authored content를 남긴 경우

그 content의 attribution에 기존 nickname이 유지되므로 해당 nickname도 역사적 attribution 보호를 위해 reserved 상태로 유지한다.

#### nickname reservation이 필요하지 않은 경우

탈퇴한 사용자가 공개적으로 보존되는 질문/답변 등 nickname attribution이 필요한 공개 콘텐츠를 전혀 남기지 않은 경우에는 그 nickname을 영구적으로 예약할 필요는 없다.

privacy/withdrawal 처리가 완료된 후 다른 사용자가 재사용할 수 있도록 하는 방향이다.

구현 방식 및 exact cleanup timing은 후속 technical/privacy design에서 정한다.

#### profile과 공지 구독

profile 정보가 변경되었다고 기존 공지 subscription을 자동 변경해서는 안 된다.

예: 학번/관심정보 변경 → 기존 subscription 유지

profile 정보는 추천에 활용할 수 있지만 추천과 실제 구독 변경은 별개의 행동이다.

이는 D-12와 일관되게 유지한다.

## D-04 — 학생·회원 인증

상태: **HUMAN_APPROVED**.

계정 생성과 회원 인증을 분리하며, 첫 MVP는 관리자 수동 검토를 사용한다.

| 기본 인증 대상 | 사용할 수 있는 증빙 |
| --- | --- |
| 경북대학교 인공지능전공 재학생 | 학교 제공 문서/화면 등 본인, 전공 소속, 필요한 학번대를 확인할 수 있는 증빙 |
| 입학이 확정된 경북대학교 인공지능전공 신입생 | 합격 또는 등록 사실과 인공지능전공 입학 예정임을 확인할 수 있는 증빙 |

입학 예정 신입생에게 학생증 보유를 필수로 요구하지 않는다. 불필요한 개인정보 제출도 요구하지 않는다. 복수전공·부전공생, 졸업생, 기타 구성원은 기본 인증 대상에 자동 포함하지 않으며 후속 정책 승인으로 확대한다.

회원의 현재 verification 상태는 최소 **미인증, 인증됨, 인증 취소됨 / revoked**를 구분한다. 개별 verification application의 처리 상태는 별도로 최소 **심사 중, 승인됨, 거절됨, 만료됨, 신청자 취소됨**을 구분한다. 신청자 취소는 아직 심사 중인 신청을 사용자가 취소하는 사건이며, 이미 인증된 회원의 verification revoke와 다르다. 운영상 restricted는 D-06/D-17의 별도 축이다. 이 구분은 제품 의미이며 exact DB enum이나 table schema를 확정하지 않는다. 미인증 회원의 신청이 30일 미처리되면 신청은 만료되고 현재 회원 verification 상태는 미인증으로 복귀하며, 원본은 D-05에 따라 삭제하고 새 증빙으로 재신청할 수 있다. 만료는 심사 후 거절·기존 인증 취소·인증 회원의 정기 만료와 다르다. 거절되어도 계정 자체를 삭제·정지하지 않으며 필요한 경우 새로운 증빙으로 재신청할 수 있다.

첫 MVP에서 인증을 정기적으로 자동 만료시키거나 매 학기 전원 재인증하지 않는다. 인증은 AICHIVE가 특정 시점에 대상 구성원 자격을 확인했다는 의미이며, 현재 재학 여부를 실시간으로 영구 보증하지 않는다.

부정 인증·잘못된 승인 등 인증 자체의 신뢰성이 훼손되면 지정 관리자가 인증을 취소할 수 있다. 회원 자격과 운영 제재는 구분한다. 구분의 예는 타인의 증빙 사용에 대한 인증 취소와 스팸·욕설 등 운영규칙 위반에 대한 계정/활동 제한이다.

미인증 사용자는 공개 공지와 Q&A 검색·열람, 개인화 공지, 출처 구독, 프로필 관리, 회원 인증 신청을 사용할 수 있다. 질문·답변 작성, 채택, 도움됨, 정보 상태 제보, 신규 공지 출처 요청 등 커뮤니티 기여 기능은 인증 회원에게 제공하는 것을 기본으로 하며, 정확한 권한은 D-06을 따른다.

### 승인된 상세 정책 (2026-10-06)

목적: AICHIVE에서 누가 실제 인공지능전공 구성원으로 인증될 수 있는지, 어떻게 심사하며, verification 상태가 무엇을 의미하는지 정한다.

#### 계정 생성과 verification 분리

계정 생성과 member/student verification은 별개다.

사용자는 계정을 만든 뒤 미인증 상태로 서비스를 일부 사용할 수 있다.

verification을 마쳐야만 D-06에서 정한 community write 권한 등을 얻는다.

#### 기본 verification 대상

첫 MVP에서 기본적으로 verification 가능한 대상:

1. 경북대학교 전자공학부 인공지능전공 현재 재학생
2. 입학/등록이 확인 가능한 인공지능전공 신입생

신입생도 입학 직후 verification할 수 있어야 한다.

#### 신입생 student ID 강제 금지

신입생은 아직 학생증이 발급되지 않았을 수 있으므로 학생증만 verification 수단으로 강제하지 않는다.

입학/등록 및 인공지능전공 소속을 충분히 확인할 수 있는 자료를 사용할 수 있다.

#### 기본 verification 범위 밖

다음 그룹을 첫 MVP 기본 verification 대상에 자동 포함하지 않는다.

예:

- 복수전공
- 부전공
- 타과 학생
- 졸업생
- 기타 관계자

이들을 향후 지원하려면 명시적으로 eligibility 정책을 확장한다.

즉 첫 MVP에서 자동 추론하거나 임의로 verified member로 취급하지 않는다.

#### verification 방식

첫 MVP는 관리자 수동 심사를 기본으로 한다.

AI/OCR이:

- 증빙을 읽고
- 자동으로 학생 여부를 판단하고
- 자동 승인

하는 흐름을 첫 MVP verification authority로 사용하지 않는다.

보조 기술을 향후 사용할 수 있더라도 Product Policy상 자동 승인 시스템으로 간주하지 않는다.

#### 재학생 증빙

현재 재학생은 다음 사실을 필요한 수준에서 확인할 수 있는 학교가 제공하는 문서/화면 등을 제출할 수 있다.

- 본인임을 verification하는 데 필요한 정보
- 인공지능전공 소속
- 신뢰 가능한 cohort/입학년도 등 필요한 정보

불필요한 개인정보는 사용자가 가릴 수 있어야 한다.

#### 신입생 증빙

신입생은:

- 입학/등록 사실
- 인공지능전공 대상자임을 확인할 수 있는 사실

을 확인할 수 있는 자료를 제출할 수 있다.

학생증이 없다는 이유만으로 verification을 거절하는 구조로 만들지 않는다.

#### 회원의 현재 verification 상태

회원의 현재 verification 상태와 개별 verification application의 처리 상태는 서로 다른 제품 개념으로 구분해야 한다.

회원 상태는 개념적으로 최소 다음을 구분한다.

- 미인증
- 인증됨
- 인증 취소됨 / revoked

계정의 운영상 `restricted`는 D-06/D-17에서 다루는 별도 축이며 verification과 동일한 state machine으로 합치지 않는다.

#### 개별 verification application 처리 상태

개별 신청은 개념적으로 최소 다음을 구분한다.

- 심사 중
- 승인됨
- 거절됨
- 만료됨
- 신청자 취소됨

`신청자 취소됨`은 사용자가 아직 pending인 신청을 스스로 취소한 경우다. 이미 승인된 verification을 관리자가 나중에 revoke하는 사건과 완전히 다르다.

`만료됨`은 기존 HUMAN_APPROVED 30일 미처리 application 만료의 의미다. 회원 인증 상태나 정기적인 인증 만료와 혼동하지 않는다.

이 목록은 제품 의미를 설명하며 exact enum name, DB column, table schema를 확정하지 않는다.

#### 두 상태 축의 사건별 결과

| 사건 | 개별 application 처리 | 회원의 현재 verification 및 결과 |
| --- | --- | --- |
| 정상 승인 | 심사 중 → 승인됨 | 미인증 → 인증됨. 원본은 D-05 승인 결정 후 7일 이내 삭제 정책을 따른다. |
| 관리자 심사 후 거절 | 심사 중 → 거절됨 | 미인증 유지. 계정 자체를 삭제하거나 제한하지 않는다. 새 증빙으로 재신청할 수 있으며 원본은 D-05 거절 통보 후 7일 이내 삭제 정책을 따른다. |
| 제출 후 30일 미처리 | 심사 중 → 만료됨 | 미인증 유지/복귀. pending raw proof를 반드시 삭제하고 새 증빙으로 재신청할 수 있다. |
| pending 신청의 신청자 취소 | 심사 중 → 신청자 취소됨 | 미인증 유지/복귀. 원본은 D-05에 따라 가능한 한 신속하게 삭제한다. verification revoked라고 부르지 않는다. |
| 기존 verification 신뢰성 상실 | 신청자 취소와 별개의 기존 인증 revoke 사건 | 인증됨 → 인증 취소됨 / revoked. 이미 삭제된 원본을 다시 생성·복구한다고 가정하지 않고 D-05/D-17의 필요한 최소 audit metadata만 다룬다. |

예: 회원 미인증 상태에서 인증 신청을 제출하면 application이 심사 중이 된다. application이 정상 승인되면 application은 승인됨, 회원 verification은 인증됨이 된다.

#### 거절

관리자가 제출자료를 검토한 뒤 현재 자료로는 verification 기준을 충족하지 못한다고 판단한 경우: `거절됨`

거절되었다고 계정을 삭제하지 않는다.

사용자는 미인증 회원으로 남을 수 있으며 필요한 경우 새로운 증빙으로 재신청할 수 있다.

#### 30일 미처리 HUMAN_APPROVED 상태 전이

신규 보완정책:

초기: 회원 verification 상태 = 미인증

사용자가 verification application 제출: application → 심사 중. 회원의 현재 verification 상태는 미인증으로 유지한다.

관리자가 제출 후 30일 동안 해당 신청을 처리하지 않은 경우:

- 해당 verification application = `만료됨`
- 회원의 현재 verification 상태 = `미인증`으로 복귀
- 해당 pending raw verification proof는 D-05에 따라 삭제
- 사용자는 새로운 증빙으로 다시 verification을 신청할 수 있음

예:

예의 두 축: application은 신청 → 심사 중 → 30일 미처리 → 만료됨; 회원의 현재 verification은 심사 중에도 미인증이며 만료 후에도 미인증이다. 원본은 반드시 삭제하고 새 증빙으로 재신청할 수 있다.

#### 30일 만료와 거절 구분

30일 미처리 expiration은 `거절됨`이 아니다.

거절: 관리자가 실제로 심사한 후 기준 미충족 판단.

만료: 관리자가 기간 내 처리하지 못해 application이 자동 종료.

사용자에게: `인증이 거절되었습니다` 라고 표시하면 안 된다.

개념적으로: `인증 신청이 만료되었습니다. 다시 신청할 수 있습니다.` 가 적절하다.

#### 30일 만료와 verification revoke 구분

30일 미처리 expiration은 기존 인증의 취소/revoke와도 다르다.

revoke: 이미 인증된 사용자의 verification이 나중에 잘못된 인증/허위 증빙 등으로 인해 무효화되는 것.

expiration: 아직 승인되지 않은 pending 신청이 처리되지 않은 채 종료되는 것.

#### 자동 정기 재인증 없음

첫 MVP에서 verified member에게: 매 학기 매년 등의 자동 expiration/reverification을 요구하지 않는다.

verification은: “AICHIVE가 해당 시점에 제출자료를 검토하여 구성원 기준을 충족했다고 확인했다” 는 의미다.

영구적으로 현재 재학상태를 실시간 보증한다는 뜻은 아니다.

#### verification revoke

허위/잘못된 verification이 확인되는 경우 기존 verification을 취소/revoke할 수 있다.

이미 인증된 회원의 현재 verification은 인증됨 → 인증 취소됨 / revoked로 바뀐다. 이는 pending application의 신청자 취소가 아니다. 기존 raw proof가 retention 정책에 따라 이미 삭제되었다면 다시 생성하거나 복구하지 않으며, 필요한 최소 audit metadata만 기존 D-05/D-17 정책에 따라 다룬다.

예:

- 타인의 증빙 사용
- 잘못된 verification 승인 확인

그러나: 욕설 스팸 운영규칙 위반

같은 behavior 문제는 verification revoke의 이유로 사용하지 않는다.

행동 문제: → restriction

verification 자체의 오류: → revoke

로 분리한다.

이는 D-06/D-17과 일관되게 유지한다.

#### verification과 public identity

verified 상태가 되면 D-03에 따라 verified cohort 등을 trusted display metadata로 사용할 수 있다.

미인증 사용자가 임의로 입력한 학번대와 verified cohort는 동일하게 취급하지 않는다.

#### verification과 권한

미인증/인증에 따른 실제 서비스 권한 차이는 D-06을 따른다.

## D-05 — 인증 데이터 보존

상태: **HUMAN_APPROVED**.

회원 인증에 필요한 개인정보만 최소 수집한다. 증빙은 자격 확인을 위한 임시 자료이며 장기 프로필 데이터로 사용하지 않는다. 사용자는 불필요한 개인정보를 가리고 제출할 수 있어야 한다.

| 원본 증빙 상태/사건 | 보관·삭제 정책 |
| --- | --- |
| 심사 중 | 제출 후 최대 30일까지 임시 보관한다. 30일 동안 처리되지 않으면 신청을 만료 처리하고 원본을 삭제한다. 회원의 현재 verification 상태는 미인증으로 복귀하며 새로운 증빙으로 재신청할 수 있다. |
| 승인 | 승인 결정 후 7일 이내 원본 삭제 |
| 거절 | 거절 통보 후 7일 이내 원본 삭제 |
| 사용자가 심사 중 신청 취소 | 가능한 즉시 원본 삭제 |
| 회원 탈퇴 | 심사 중 원본은 즉시 삭제 대상. 이미 승인 또는 거절된 application의 원본은 각각 승인 결정 후 7일 이내 / 거절 통보 후 7일 이내 삭제 정책을 따른다. 탈퇴가 해당 기한 내 발생한 경우 이미 삭제되었다고 가정하지 않는다. |

이 표의 심사 중·승인됨·거절됨·만료됨·신청자 취소됨은 개별 application의 처리 의미다. 신청자 취소 시 application은 신청자 취소됨, 회원의 현재 verification은 미인증 유지/복귀이며 기존 인증 revoke와 다르다. 승인 시 회원은 인증됨, 거절·30일 미처리 만료 시 회원은 미인증이다. 원본 처리의 기존 최대 30일, 승인 결정/거절 통보 후 7일, 가능한 즉시 신청자 취소 삭제 기준은 변경하지 않는다.

인증 완료 후에는 장기적으로 필요한 결과정보만 남긴다. 예시는 인증 상태, 검증된 학번대/입학연도, 필요한 경우 회원 유형, 인증 시점·방식, 처리 관리자, 필요한 경우 결정/취소 사유 코드다. 예시가 모든 필드의 필수 수집을 뜻하지는 않는다.

학생증 이미지, 학적 화면 원본, 합격증 원본, 실명, 전체 학번, 인증에 불필요한 개인정보를 결과 데이터로 장기 보관하는 것을 기본 정책으로 하지 않는다.

원본은 인증 업무를 위해 지정된 관리자만 접근할 수 있다. 일반 관리자에게 자동 접근권을 부여하지 않으며 다른 사용자 접근, 인증 목적 외 사용, 외부 공유를 금지한다.

나중에 인증을 취소해도 과거 원본을 장기간 다시 보관하지 않는다. 취소 상태·시점·사유·처리자 등의 최소 감사정보만 유지한다. 탈퇴 후 인증 처리 관련 최소 감사정보는 최대 90일 동안 제한적으로 보관한 뒤 삭제하거나 개인과 연결되지 않도록 처리하는 것을 기본 정책으로 한다.

storage, encryption, signed URL, DB 구조 등은 후속 security/database task에서 결정한다. 더 많은 개인정보 수집이나 더 긴 보존은 별도의 명시적 승인이 필요하다.

### 승인된 상세 정책 (2026-10-06)

목적: verification을 위해 제출되는 민감한 증빙을 필요한 범위에서만 수집하고, 필요 이상으로 장기간 보관하지 않는다.

#### data minimization

verification proof는 profile 사진이나 장기 사용자 profile asset이 아니다.

목적: “현재 verification 신청을 검토하기 위한 임시 증빙”

이다.

사용자에게: verification에 필요하지 않은 개인정보는 가리고 제출할 수 있도록 안내한다.

#### raw proof의 의미

raw proof 예:

- 학생증 이미지
- 학사시스템 화면 캡처
- 입학/등록 관련 원본
- 기타 verification 심사용 원본 이미지/문서

이러한 raw proof를 verification 이후 일반 profile 데이터처럼 영구 보존하지 않는다.

#### pending application — 최대 30일

HUMAN_APPROVED 정책:

심사 중인 verification application의 raw proof는 제출 후 최대 30일까지만 pending 상태로 유지할 수 있다.

제출 후 30일 동안 관리자가 처리하지 않으면:

- application을 만료 처리한다.
- raw verification proof를 삭제한다.
- 회원의 현재 verification 상태를 미인증으로 복귀시킨다.
- 사용자는 재신청할 수 있다.

중요: `30일 후 삭제할 수 있다` 가 아니라 `30일 미처리 시 application 만료 + raw proof 삭제` 가 mandatory policy다.

#### 승인된 경우

verification 승인 결정 후: raw proof는 승인 결정일로부터 7일 이내 삭제한다.

승인 후 원본 학생증/학사화면/입학증빙을 장기 profile 데이터처럼 보관하지 않는다.

#### 거절된 경우

verification 거절 후: 사용자에게 거절 결과를 알린 뒤 raw proof를 7일 이내 삭제한다.

#### 사용자가 pending 신청 취소

사용자가 아직 pending인 verification application을 취소하면: 해당 raw proof는 가능한 한 신속하게 삭제하는 것을 목표로 한다.

이때 application 상태는 신청자 취소됨이며 회원의 현재 verification 상태는 미인증 유지/복귀다. 이를 기존 인증의 verification revoked로 취급하지 않는다.

불필요하게 retention 기간 끝까지 보관하지 않는다.

#### 승인 후 남길 수 있는 최소 정보

verification 완료 후에는 raw proof 대신 운영상 필요한 최소 verification result/audit metadata만 남긴다.

예시:

- 현재 verification 상태
- verified cohort / 입학년도
- membership type이 필요하다면 해당 값
- verified_at
- verification method
- reviewer
- 필요한 경우 reason/status code

중요: 위 예시는 가능한 최소 metadata의 예시이며 모든 필드를 반드시 장기 보존한다는 의미는 아니다.

실제 최소 필요 데이터만 유지한다.

#### 장기 보존하지 않는 데이터

기본적으로 다음은 verification 이후 장기 보존 대상이 아니다.

- 학생증 이미지
- 학사시스템 screenshot 원본
- 입학/등록 증빙 원본
- 실명
- 전체 학번
- verification에 필요하지 않은 개인정보
- 불필요한 민감정보

#### raw proof 접근 권한

raw verification proof는 아무 관리자나 볼 수 없다.

D-17과 연결하여: Verification Reviewer capability가 있는 지정된 verification 심사자만 실제 verification 심사 목적으로 접근할 수 있다.

예: Q&A moderator 공지 출처 관리자

라는 이유만으로 raw proof 접근 권한을 갖지 않는다.

#### 외부 공유 / 목적 외 사용

verification proof를:

- 다른 일반 사용자에게 공개
- unrelated 운영 목적에 사용
- 별도 목적을 위해 외부 공유

하지 않는다.

추가 목적이 필요하다면 별도의 명시적 정책/동의가 필요하다.

#### verification revoke와 old proof

이미 raw proof가 retention 정책에 따라 삭제된 뒤 verification이 나중에 revoke되더라도 과거 raw proof를 다시 생성하거나 복구한다는 전제를 두지 않는다.

revoke 시 필요한 경우:

- 상태
- 시점
- 사유
- reviewer

등 최소 audit metadata만 다룬다.

#### 회원 탈퇴

withdrawal 시:

현재 pending application이 있다면:

- pending raw proof는 즉시 삭제를 목표로 한다.

이미 승인 또는 거절된 application의 raw proof는 각각 승인 결정 후 7일 이내 / 거절 통보 후 7일 이내 삭제 정책을 따른다. 탈퇴가 해당 기한 내 발생한 경우 raw proof가 이미 삭제되었다고 가정하지 않으며, 기존 삭제 기한은 그대로 적용된다.

탈퇴 후 verification 관련 최소 audit 정보는 운영상 필요한 경우 최대 90일까지 보관한 뒤:

- 삭제

또는

- 사용자와 unlink/de-identify

하는 방향이다.

이 90일 정책은 raw proof 보관을 의미하지 않는다.

raw proof와 최소 audit metadata를 반드시 구분한다.

#### technical storage

다음은 Product Spec에서 지금 exact implementation으로 고정하지 않는다.

- storage provider
- encryption implementation
- signed URL mechanism
- exact database table design
- object-storage path

다만 실제 기술 설계는 위 privacy/retention invariant보다 약해질 수 없다.

#### 추가 수집/보관

향후 더 많은 verification data를 수집하거나 더 오래 보관할 필요가 생긴다면 기존 정책을 조용히 확장하지 않는다.

명시적인 human product/privacy decision을 거쳐야 한다.

## D-06 — 역할과 권한

상태: **HUMAN_APPROVED**.

신입생·기존 재학생을 별도 권한 역할로 구분하지 않는다. 권한은 로그인, 회원 인증 상태, 리소스 소유 관계, 계정 제한 상태, 명시적으로 부여된 관리자 권한으로 정한다.

제품 actor는 **Guest, Member(로그인했지만 회원 인증 전), Verified Member, Owner, Restricted Member, Admin, Verification Reviewer**다. Owner는 전역 계정 등급이 아니라 특정 리소스를 만든 사람이라는 관계다.

아래 표의 인증 회원 권한은 제한 조치가 없는 기본 커뮤니티 권한이며, 제한된 계정은 뒤의 별도 규칙을 적용한다.

| 행동/리소스 | Guest | 미인증 Member | Verified Member |
| --- | --- | --- | --- |
| 공개 공지 열람·공개 Q&A 검색/열람 | 허용 | 허용 | 허용 |
| 개인화 공지·출처 구독 | 불허 | 허용 | 허용 |
| 자신의 프로필 관리 | 불허(로그인 필요) | 허용 | 허용 |
| 회원 인증 신청 | 불허(로그인 필요) | 허용 | 인증 절차는 D-04를 따름 |
| 질문·답변 작성 | 불허 | 불허 | 허용 |
| 답변 채택 | 불허 | 불허 | 자신의 질문에서만 허용 |
| 도움됨·정보 상태 반응/제보 | 불허 | 불허 | 허용; 상세 행동은 D-09/D-11을 따름 |
| Q&A 질문·답변·사용자 신고 | 불허 | 로그인·이메일 소유 확인·활성·운영상 제한 없음이면 허용 | 동일한 네 조건을 충족하면 허용 |
| 신규 공지 출처 요청 | 불허 | 불허 | 허용; 상세 workflow는 D-13을 따름 |
| 관리자 기능 | 불허 | 불허 | 인증 회원 자격만으로는 불허 |

Q&A 신고 자격은 로그인 완료, 이메일 소유 확인 완료, 활성 계정, 운영상 제한되지 않은 계정의 네 조건으로 정한다. 학생/member verification과 프로필 완료는 신고 필수조건이 아니므로 조건을 충족한 미인증·인증 취소 회원도 신고할 수 있다. Guest, 운영상 제한된 회원, 탈퇴 회원은 신고할 수 없다. 신고 검토·조치는 별도의 명시적 qna_moderator capability가 있어야 한다. 다른 사람 콘텐츠의 임의 수정, 다른 사람 질문의 답변 채택, 학생 인증 승인, 공지 출처 승인, 관리자 기능 접근은 인증 회원이라는 이유만으로 허용되지 않는다. 기존 일반 Q&A 작성·채택·평가 권한은 변경하지 않는다.

질문 작성자는 그 질문의 Owner, 답변 작성자는 그 답변의 Owner다. 질문 작성자만 자신의 질문에서 답변을 채택할 수 있고 다른 사람 콘텐츠를 수정할 수 없다. 작성자의 수정·삭제 lifecycle은 D-07을 따른다.

Restricted Member의 회원 인증과 운영 제재는 별개다. 인증 자격 문제가 없는 계정의 인증 상태를 제거하지 않고 활동을 제한할 수 있다. 기본적으로 공개 콘텐츠 읽기는 가능하고 질문·답변 등 write action과 도움됨·상태 제보·출처 요청 등 참여 기능은 제한할 수 있다. 구체적인 제한 유형·해제는 **HUMAN_APPROVED인 D-17**을 따르며, 정확한 제재 기간은 후속 운영정책에서 별도로 결정한다.

Issue #25 최종 승인에 따라 운영상 제한된 회원의 신규 신고는 불허한다. 본인에게 적용된 관리자 조치의 앱 내 재검토 요청은 별도 권한이며 활성 계정이라면 학생 인증 취소·활동 제한 상태에도 허용한다. 탈퇴 계정의 로그인은 다시 허용하지 않는다.

인증 취소는 인증 자격 자체의 신뢰성이 깨진 경우 사용한다. 취소되면 기본적으로 미인증 Member 수준의 권한으로 돌아간다.

Admin은 명시적으로 부여된 관리 기능만 수행한다. 비공개 데이터 전체에 대한 포괄적 접근권을 자동으로 갖지 않으며, 인증 원본은 Verification Reviewer 등 별도 인증 검토 권한이 있는 관리자만 접근한다. 세부 관리자 역할·임명·회수·moderation·audit는 **HUMAN_APPROVED인 D-17**을 따른다.

다른 일반 사용자는 이메일, 인증 원본, 비공개 인증정보, 내부 관리자 메모, 기타 private system/user data에 접근할 수 없어야 한다. 후속 server authorization/RLS는 이 제품 권한보다 넓은 접근을 임의로 허용해서는 안 된다.

유예된 시간표/snapshot에 현재 별도 제품 권한을 부여하지 않는다. 기능 승인 시 D-15/D-16에서 정의한다. 표와 본문에 명시되지 않은 세부 권한을 임의의 기본값으로 확정하지 않는다.

### 승인된 상세 정책 (2026-10-06)

목적: 서비스 기능 접근권한을 학년/선후배가 아니라 로그인, verification, ownership, restriction, admin capability를 기반으로 정한다.

#### 신입생/재학생 role 구분 금지

일반 서비스 권한에서:

- Freshman
- Senior

등을 별도의 permission role로 사용하지 않는다.

예: 4학년이라서 자동 moderation 권한 선배라서 답변 삭제 권한 신입생이라서 질문 작성 불가

같은 구조를 만들지 않는다.

#### 개념적 actor

최소한 다음 actor/상태를 구분한다.

1. Guest
2. Member — 로그인했지만 member verification 미완료
3. Verified Member
4. Owner — 특정 resource의 작성자/소유관계
5. Restricted Member
6. Admin capability holder
7. Verification Reviewer

`Owner`는 global role이 아니다.

예: 질문 A의 작성자는 질문 A의 Owner지만 질문 B의 Owner는 아니다.

#### Guest

Guest는 로그인하지 않은 사용자다.

허용:

- 공개 공지 열람
- 전체 공개 공지 탐색
- 공개 Q&A 검색/열람

불허:

- profile 관리
- verification 신청
- 개인 공지 subscription 저장
- 질문 작성
- 답변 작성
- 질문자 채택
- D-09 정보평가
- D-11 도움평가
- 출처 요청
- 관리자 기능

Issue #25의 Q&A 신고와 관리자 조치 재검토 요청도 Guest에게 허용하지 않는다.

특히: profile 관리와 verification 신청은 로그인 필요 기능이다.

#### 미인증 로그인 Member

허용:

- Guest의 공개 열람 기능
- 개인 profile 관리
- verification 신청
- D-12에 따른 공지 구독/구독해제
- 내 공지 이용
- 전체 공지 탐색

Issue #25의 네 가지 신고 자격 조건을 모두 충족하면 Q&A 신고도 허용한다. 자신의 관리자 조치에 대한 앱 내 재검토 요청은 D-17의 활성 작성자 권한을 따른다.

불허:

- 일반 Q&A 질문 작성
- 일반 Q&A 답변 작성
- D-10 채택
- D-09 정보상태 평가
- D-11 도움 평가
- D-13 새 출처 요청
- admin 기능

즉 미인증 회원도 공지 개인화와 조건을 충족한 Q&A 신고를 사용할 수 있다. 일반 Q&A 작성·채택·D-09/D-11 평가·새 출처 요청 권한은 기존과 같이 verification 이후 부여하며, 본인 조치의 재검토는 별도 권한이다.

#### Verified Member

일반 community 기능을 사용할 수 있다.

허용 예:

- 질문 작성
- 답변 작성
- 자기 질문의 답변 채택
- 자기 답변 작성
- D-09 정보 평가
- D-11 도움 평가
- D-13 공지 출처 요청
- 신고 — Issue #25의 로그인·이메일 소유 확인·활성·운영상 제한 없음 조건 적용
- 자기 resource의 허용된 수정

그러나 verification되었다는 이유만으로:

- 다른 사용자의 콘텐츠 수정
- 다른 사용자의 질문 답변 채택
- 다른 사용자의 verification 승인
- 공지 출처 승인
- moderation
- admin 기능

을 얻지 않는다.

#### Owner 권한

resource 소유관계에 따라 추가 동작이 가능할 수 있다.

예: 질문 작성자:

- D-07 범위 내 질문 수정
- 첫 답변 전 질문 삭제
- D-10 답변 채택/변경/취소

답변 작성자:

- D-07 범위 내 자기 답변 수정

ownership이 다른 사용자의 일반 resource까지 확장되지 않는다.

#### Restricted Member

운영상 문제가 있는 회원은 verification을 취소하는 대신 별도의 restricted state/action을 적용할 수 있다.

기본적으로 public read는 유지할 수 있으나 상황에 따라:

- 질문 작성
- 답변 작성
- D-09/D-11 interaction
- 출처 요청
- 기타 community interaction

을 제한할 수 있다.

정확한 restriction 조합/기간은 D-17 후속 운영정책 영역이다.

#### verification revoke와 restriction

verification revoke: 해당 사용자의 verification 자체가 잘못되었다고 확인된 경우.

restriction: 사용자의 서비스 행동에 문제가 있는 경우.

verification이 revoke되면 일반적으로 verified-member-only 권한을 잃고 미인증 회원 수준의 권한으로 돌아간다.

그러나 욕설/스팸 같은 behavior 문제를 verification revoke로 처리하지 않는다.

#### Admin

Admin이라는 이유만으로 모든 기능과 비공개 데이터에 접근할 수 있는 blanket super-user 모델을 제품정책으로 두지 않는다.

관리자 기능은 D-17의 explicit capability 기반으로 제공한다.

#### Verification Reviewer

verification raw proof 접근 및 verification decision에 필요한 별도 capability를 가진 운영자다.

일반 admin capability와 동일시하지 않는다.

#### private data

일반 사용자는 다른 사용자의:

- 이메일
- verification raw proof
- 전체 학번
- 비공개 개인정보

에 접근할 수 없다.

server-side authorization / RLS도 이 Product Policy보다 넓은 접근을 허용해서는 안 된다.

#### 시간표

시간표 관련 권한은 D-14~D-16이 DEFERRED이므로 현재 D-06에서 임의로 permission을 확정하지 않는다.

## D-07 — Q&A 생성·수정·삭제·다중 답변·신고

상태: **HUMAN_APPROVED**.

첫 MVP Q&A는 공개 지식 아카이브이자 구성원 간 자유로운 질의응답 공간이다. 공개 질문·답변은 누구나 검색·열람할 수 있고 작성은 D-06에 따라 인증 회원에게 제공한다. 일반 익명 질문과 비공개/비밀 질문은 제공하지 않는다.

### 질문 생성과 첨부 범위

| 필드 구분 | 내용 |
| --- | --- |
| 필수 | 제목, 본문, 카테고리 |
| 선택 | 관련 연도/학기, 관련 교과목, 태그, 참고 링크 |

일반 파일 첨부와 시간표 snapshot은 현재 첫 MVP Q&A 요구사항에 포함하지 않는다. D-08에서 별도로 승인된 답변 근거자료 attachment 예외는 해당 결정의 범위를 따른다.

### 질문과 답변 lifecycle

| 대상/상태 | 작성자 행동과 기록 |
| --- | --- |
| 질문: 아직 첫 답변이 없고 답변 0개 | 자신의 질문 수정·삭제 가능 |
| 질문: 첫 답변 등록 이후 | 공동 아카이브의 일부이므로 작성자의 일반 수정·삭제 불가. 첫 답변 이전의 수정 시점과 공개 revision history를 보존한다. |
| 질문: 답변 이후 추가 맥락 | 새로운 주제나 추가 맥락은 새 질문으로 작성한다. 기존 질문 내용과 답변의 맥락을 보존한다. |
| 답변: 작성자 수정 | 채택·평가 이후에도 자신의 답변 수정 가능. 실제 저장 내용이 변경될 때마다 수정됨 표시와 공개 revision history를 남기고 이전 내용·근거·평가를 보존한다. |
| 답변: 작성자 삭제 | 일반적인 작성자 hard delete 기능을 제공하지 않는다. 예외적 제거는 신고 또는 삭제 요청 후 moderation 절차를 사용한다. |

질문당 전체 답변 수와 동일 사용자가 같은 질문에 작성할 수 있는 답변 수 모두 제한하지 않는다. 질문 작성자도 자신의 질문에 답변할 수 있다. 도배·스팸은 답변 개수 제한 대신 신고/moderation으로 처리한다.

질문은 답변 수가 많아져도, 채택 답변이 생겨도 닫히지 않는다. 시간이 지나 새로운 정보·경험이 생기면 계속 새로운 답변을 추가할 수 있어야 한다. 나머지 채택 동작은 별도로 승인된 D-10을 따른다.

### 신고와 moderation

첫 MVP에서 질문, 답변, 사용자를 신고할 수 있어야 한다. 사유에는 개인정보/민감정보 노출, 스팸/도배, 욕설/괴롭힘/부적절한 표현, 악의적/허위 콘텐츠, 운영정책 위반, 기타 등이 포함될 수 있다. 이 예시는 최종 사유 목록을 확정하지 않는다.

신고 접수만으로 자동 숨김·삭제·계정 제한을 하지 않는다. 신고는 관리자 moderation queue로 들어가고 관리자가 검토한 뒤 필요한 조치를 결정한다. 오래되었거나 현재 사실과 달라졌다는 제보는 일반 abuse/content 신고와 구분하며 **HUMAN_APPROVED인 D-09**를 따른다.

### Issue #25 최종 승인 정책 (2026-10-11, PG-1~PG-6)

첫 승인 정책의 기록을 보존한다. PG-1/PG-2/PG-3/PG-5/PG-6과 콘텐츠 숨김·보존 범위는 유지하며, PG-4의 이미 전달된 장치 캐시 처리는 문서 상단의 현재 B 승인이 우선한다. 아래 최초 캐시 조건·추가 설계 승인 기록은 당시 의미로 읽는다.

- PG-1: D-06의 네 조건을 충족한 회원은 학생/member verification이나 프로필 완료 여부와 관계없이 신고할 수 있다. 검토·조치는 명시적인 qna_moderator capability를 요구하며 다른 관리자 capability가 이 권한이나 인증자료 접근을 자동 부여하지 않는다. 기존 일반 작성·평가 권한은 유지한다.
- PG-2: 자기 질문·답변 신고는 허용하고 자기 계정 신고는 불허한다. 사용자 신고 대상 계정은 공개 Q&A 맥락에서 안전하게 식별하며 임의의 비공개 계정 탐색이나 호출자가 지정한 actor ID를 신뢰하지 않는다. 탈퇴 작성자의 남아 있는 공개 콘텐츠도 안전한 대상 맥락이 될 수 있다.
- PG-3: 미처리 상태에서 신고자와 안정적인 대상 종류/ID가 같으면 하나의 사건으로 관리한다. pending/reviewing/escalated는 미처리 상태다. 새로운 사유·설명·공개 맥락은 원 신고를 보존하는 불변 보충 기록으로 추가하고 다른 신고자는 별도 사건을 가진다. 신규 신고와 보충 제출은 계정별 rolling 10분 5건/24시간 20건을 합산하여 원자적으로 제한한다. 동일 요청 재전송·동시 중복·no-op은 새 기록이나 제한 횟수로 계산하지 않는다. 종결된 사건에는 같은 제한 아래 새 신고를 허용하며 평생 금지나 대상 cooldown을 추가하지 않는다. 상태는 pending → reviewing → dismissed/action_taken이며 사용자 사건은 제재를 실행했다고 주장하지 않고 escalated로 운영 후속 처리를 기다릴 수 있다. 신고자 탈퇴는 caller 접근을 제거하되 사건·보충·audit와 안정적인 archive identity를 보존하고, 관리자 권한 회수·탈퇴는 이후 접근·조치를 막되 과거 audit를 보존한다. 없거나 삭제된 대상은 비공개 unavailable 맥락을 보존하여 기각/상위 처리할 수 있지만 숨김·복구하거나 제재 완료로 표시하지 않는다. 신고 수만으로 콘텐츠 숨김·계정 제재를 실행하지 않는다.
- PG-4 — 조건부 승인: 질문 숨김은 질문의 현재·과거 revision, 모든 연결 답변의 현재·과거 revision 및 근거 이미지의 일반 공개 접근을 차단한다. 답변 숨김은 해당 답변의 현재·과거 revision과 근거 이미지 접근을 차단한다. 작성자도 일반 공개 경로로 숨겨진 내용에 접근하지 못하며 직접 URL, 모든 공개 RPC, 목록·검색, 채택 내용, HTTP와 Storage에 같은 정책을 적용한다. 숨겨진 질문은 목록·검색에서 제외하고 숨겨진 답변은 일반 순위·집계·pin에서 제외한다. 직접 링크에는 필요한 opaque ID/대상 종류/일반 숨김 상태만 담은 Tombstone을 제공하고 작성자·학번대·제목·본문·근거·태그·평가·개인정보·조치 사유를 공개하지 않는다. 원본·채택·평가·시각·이력은 보존하며 복구 시 기존 기록을 유지하고 별도로 숨긴 하위 답변은 공개하지 않는다. 필요한 숨김 자료는 별도의 권한 있는 관리자 경로에서만 제공한다.
- PG-5: 작성자는 자신의 각 관리자 조치에 대해 앱 내 비공개 조치/상태 목록과 재검토 요청 경로를 사용한다. 활성 계정이면 미인증·학생 인증 취소·활동 제한 상태에도 허용하되 탈퇴 계정의 로그인은 다시 허용하지 않는다. 조치/작성자별 하나의 제한된 요청을 접수하고 재전송은 종결 후에도 같은 접수 결과를 반환한다. 이후의 별도 조치는 새로운 최초 재검토 권리를 가지며 전역 quota로 막지 않는다. 요청은 신규 신고와 구분하여 같은 Q&A 관리자 queue로 전달한다. 관리자 접수/검토/종결에는 안전한 작성자 공개 사유를 제공하고 복구는 독립된 audit 조치로 수행한다. 정교한 appeal platform, 응답 기한, 계정 제재 권한이나 가상의 외부 연락처를 추가하지 않는다.
- PG-6: 신고자는 자신의 접수 여부·접수 시각과 접수됨/검토 중/처리 완료의 개략적 상태만 확인한다. escalated는 검토 중으로 표시한다. 신고자 신원과 내부 메모는 공개하지 않는다. 작성자는 본인 조치의 종류·시각·안전한 공개 사유와 재검토 경로를 확인하며 신고자 신원·원문 주장에는 접근하지 않는다. 일반 공개 화면은 최소 Tombstone만 제공한다. 관리자 내부 사유와 작성자에게 표시할 제한된 길이의 비어 있지 않은 안전한 사유를 구분한다. 관리자에게 필요한 신고/콘텐츠/이력/audit 맥락만 제공하고 무관한 이메일·인증자료·비공개 프로필은 제공하지 않는다. 신고·audit의 새로운 보존기간은 정하지 않는다.

**최초 PG-4 필수 보안 조건 — 역사적 기록:** 실제로 격리된 Supabase Storage에서 숨김 전에 발급한 Signed URL로 숨김 후 이미지 접근이 가능한지 검증한다. 기존 Signed URL 접근이 유지되면 해당 문제 해결 전까지 AC-5를 PASS로 판정하지 않는다. 즉각적인 차단에 추가 아키텍처·권한·Storage 구조 변경이 필요하면 구체적인 해결안을 제시하고 승인 전에 STOP한다. 이 조건은 완화할 수 없다. 최초 PG-4 정책 승인은 해결안 자체를 승인하지 않았으며, 이후의 추가 승인은 다음의 한정된 구조와 조건에만 적용한다. 공개 revision history와 채택 당시 revision 열람은 이 숨김 정책을 항상 따른다.

### Issue #25 PG-4 추가 보안 설계 조건부 승인 (2026-10-11)

Q&A Private Evidence Vault + Server-side Evidence Proxy + Legacy Storage Object Conversion을 Issue #25의 구현과 격리 검증에 한정하여 승인한다. 기존 신고·작성·평가·재검토 정책은 변경하지 않는다. 이 승인만으로 실제 Storage 차단·AC-5·전체 기능이 검증됐다고 보지 않는다.

승인된 구조·권한·전환 순서·Production 경계는 현재도 유효하다. 아래에 보존한 장치 캐시까지 즉시 회수해야 한다는 최초 조건과 승인 대기만 이후의 현재 PG-4 B가 대체한다. 기존 FAIL 관측은 변경하지 않는다.

- 일반 사용자는 Storage 객체 목록·이미지 다운로드·Signed URL 발급을 직접 수행할 수 없다. 이미지 응답은 AICHIVE의 승인된 HTTP 경로로 제공하며 Storage Secret Key나 Privileged Client를 클라이언트에 제공하지 않는다. 확대된 권한은 Q&A 이미지 읽기에 필요한 제한된 서버 전용 Adapter뿐이다. 범용 Privileged API, 임의 Bucket 읽기, 포괄 관리자/다른 회원 개인정보/Verification Proof/Auth 관리/Notices 관리 접근 확대와 권한 우회 함수·RPC는 금지한다.
- 응답 전에 요청자 신원, 질문·답변의 현재 공개 상태, 상위 질문 숨김, 요청 Answer Revision, 근거 이미지의 실제 소유 관계와 관리자 접근 권한을 검증한다. 숨겨진 상위 질문의 모든 답변·과거 revision 이미지도 일반 접근을 차단한다. 관리자 전용 이미지는 명시적인 qna_moderator capability만 허용하며 다른 관리자 capability로 접근할 수 없다. 요청자의 Storage 경로·객체 이름을 신뢰하지 않고 신뢰 가능한 DB 매핑으로만 물리 경로를 결정한다.
- 권한 검증과 이미지 응답 사이의 동시성을 검증한다. 오래된 권한 판단으로 숨김 완료 이후 이미지를 새로 반환하는 경쟁 조건을 방지해야 하며, 이 안전성을 입증하지 못하면 STOP한다.
- 모든 현재·과거 근거 이미지를 보존한다. 논리적 Evidence ID, Answer ID, Revision ID, 원본 bytes, MIME Type, 이미지 크기, 수정 이력, D-10 채택, D-09 정보 평가와 D-11 도움 평가를 유지하고 물리 경로만 전환한다. 일부 최신 이미지만 전환하지 않는다.
- 전환 순서는 **기존 Q&A Evidence inventory → 신뢰 가능한 논리 ID/물리 경로 확인 → 새 Private Vault 복사 → 원본/복사본 SHA-256 비교 → 크기/MIME 검증 → DB 매핑 기록 → 새 경로 접근 검증 → 이전 물리 경로 폐쇄 → 기존 Signed URL 차단 확인 → 최종 전환 완료 기록**이다. 실패·부분 완료 단계와 재시도 가능한 작업 journal을 유지하며 DB/Storage 작업을 하나의 원자적 transaction으로 가정하지 않는다. 복사·검증에 실패하면 기존 객체를 삭제하지 않고, 부분 완료·중복 재시도에서도 잘못된 객체를 공개하지 않는다. 이전 물리 경로를 영구히 재사용하지 않아 오래된 URL이 다시 유효해지지 않게 한다.
- 실제 격리 Supabase Storage에서 기존 Anonymous/Authenticated/Bulk Signed URL을 독립적으로 검증한다. HTTP status, response bytes, Cache-Control, CDN/cache behavior, 이전 URL 재사용, 객체 경로 재사용, 전환 직후·숨김 후·복구 후 접근을 확인한다. 기존 URL·캐시가 원본 bytes를 반환하면 AC-5는 FAIL/BLOCKED다. 새로운 Signed URL 발급 차단만으로 통과시키거나 짧은 만료시간·만료 대기를 해결로 주장하지 않는다. 즉시 기존 URL·캐시 차단을 충족하지 못하면 남은 위험·대안을 설명하고 STOP한다.
- 이전 URL로 이미 전달되어 브라우저에 저장된 원본 bytes와 서버/CDN에서 새로 전달하는 bytes를 구분하여 검증한다. 원본 경로 폐쇄·영구 경로 재사용 금지·CDN purge·향후 Proxy의 private/no-store는 이미 존재하는 브라우저 캐시를 전역 회수했다는 증명이 아니다. 현재 승인은 기존 브라우저 캐시를 요구사항에서 제외하거나 만료 대기·사용자 cache clearing을 해결로 받아들이지 않는다. 즉시 차단 조건을 충족할 수 없는 경계는 남은 위험과 대안을 제시하여 STOP하고 명시적인 인간 정책 결정을 받아야 하며, 임의로 완화하지 않는다.
- Forward-only 035+와 새로운 비공개 물리 매핑/전환 기록을 사용하고 기존 001~034 및 hash를 변경하지 않는다. 독립 Synthetic Scratch DB와 격리 Storage에서 기존 데이터/실패 시 원본 보존, SHA/크기/MIME, 재시도·중복 방지, 이전 경로 폐쇄, 복구 후 기존 공개/숨김 상태 유지, Dump/Restore, Rollback/Retry를 검증한다. 실제 사용자 데이터나 기존 개발 DB를 초기화하지 않는다.
- Production Storage 이동, Production Bucket 변경, Production DB migration과 배포는 승인하지 않는다. Production 전환·복구 계획은 문서로만 작성하며 실제 적용은 별도 승인을 요구한다. 추가 아키텍처·권한 확대·개인정보 위험이 발생하면 범위를 임의로 확대하지 않고 STOP한다. 모든 AC-1~AC-10과 기존 필수 검증이 관측되어 통과한 뒤 ready-for-review에서 STOP하며, 독립 리뷰·PR·Squash merge·Issue 종료·브랜치 삭제·배포는 승인하지 않는다.

Moderation의 승인된 제품 방향은 문제 없음/신고 기각, 경고·안내, 콘텐츠 숨김, 필요한 범위의 콘텐츠 제거, 사용자 활동 제한, 필요한 경우 계정 제한이다. 세부 결과·권한·운영 절차는 **HUMAN_APPROVED인 D-17**을 따른다.

일반적인 콘텐츠 숨김은 tombstone을 남기는 것을 우선한다. 개인정보, 법적 문제, 보안 문제 등 본문 자체를 보존하면 안 되는 경우 필요한 범위에서 hard delete할 수 있다.

### 회원 탈퇴 후 공개 아카이브

탈퇴 후에도 기존 질문·답변과 작성 당시 공개된 학번대·닉네임을 유지하며 작성자 상태에 탈퇴됨을 추가한다. 예: `26학번 · 감자도리 · 탈퇴됨`. 탈퇴 사용자는 로그인하거나 기존 콘텐츠를 수정할 수 없다. 이메일·인증 증빙 등 비공개 개인정보는 공개하지 않는다. 인증자료 보존·삭제는 D-05를 따른다.

### 승인된 상세 정책 (2026-10-06)

목적: AICHIVE Q&A를 단순 일회성 게시판이 아니라 장기간 지식이 축적되는 public archive로 운영한다.

#### 공개성

첫 MVP Q&A는 공개 지식 아카이브다.

Guest도:

- 공개 질문 읽기
- 공개 답변 읽기
- 공개 Q&A 검색

이 가능하다.

질문/답변 작성은 D-06에 따라 인증 회원에게 허용한다.

#### 익명/비밀글

첫 MVP에서 일반적인:

- 완전 익명 질문
- 익명 답변
- 비공개 질문
- 비밀 질문

기능을 제공하지 않는다.

향후 특수 요구가 생기면 별도 Product Decision으로 다룬다.

#### 질문 필수정보

질문 작성 시 최소한 다음을 요구한다.

필수:

- 제목
- 본문
- 카테고리

선택 가능한 metadata 예:

- 연도/학기
- 관련 교과목
- 태그
- 참고 링크

정확한 category taxonomy나 tag UX는 후속 설계에서 구체화할 수 있다.

#### 일반 파일 첨부

일반적인 Q&A arbitrary file attachment는 첫 MVP 필수 기능으로 두지 않는다.

그러나 D-08에서 HUMAN_APPROVED된: `공식자료 기반 답변의 근거 이미지/자료 첨부` 는 별도 예외로 허용한다.

시간표 snapshot attachment는 D-16 DEFERRED다.

#### 질문 — 첫 답변 전

아직 답변이 하나도 없는 질문은 질문 작성자가:

- 수정 가능
- 삭제 가능

#### 질문 — 첫 답변 후

첫 답변이 등록되는 순간부터 질문 작성자는 질문을 일반적인 방식으로 수정하거나 삭제할 수 없다.

이유: 다른 사용자의 contribution이 연결되었기 때문이다.

첫 답변 이전에 작성된 질문 revision의:

- `수정됨` 표시
- 수정 시점
- 사용자에게 확인 가능한 revision history

를 보존한다.

#### 질문 맥락 보존

첫 답변 이후에는 오타 수정이나 주제 유지 확인을 제출하더라도 질문 수정이 허용되지 않는다. 첫 답변 등록과 수정·삭제가 동시에 요청되어도 저장 계층에서 이 정책을 지킨다. 이후 답변 수가 바뀌더라도 첫 답변 등록 이력은 유지한다.

새로운 주제나 추가 맥락은 새 질문을 작성한다.

#### 답변 수 제한

한 질문의 총 답변 수 제한 없음.

한 사용자가 같은 질문에 작성할 수 있는 답변 수도 첫 MVP 제품정책상 별도 count limit을 두지 않는다.

예: 동일 사용자가 추가 근거/새 경험/새 시점의 정보를 새 답변으로 다시 제공할 수 있다.

질문 작성자가 자기 질문에 직접 답변하는 것도 허용한다.

스팸/도배는 답변 숫자를 기계적으로 제한하는 방식이 아니라 신고/moderation으로 처리한다.

#### 답변 수정

답변 작성자는 자기 답변을 수정할 수 있다.

실제 저장 내용이 바뀌는 모든 변경은:

- 수정됨 표시
- revision history

를 남긴다. 오타·표현 수정도 포함한다. 정규화 후 동일한 내용을 다시 저장하면 새 revision을 만들지 않는다.

D-09/D-10/D-11의 revision 정책과 연결한다.

#### 답변 삭제

답변 작성자에게 일반적인 hard delete 기능을 제공하지 않는다.

이유: 이미 다른 사용자들이 읽고, 채택/평가/후속 답변 등 archive context가 연결될 수 있기 때문이다.

삭제가 필요한 예외 상황은:

- 신고
- 삭제 요청
- moderation

등을 통해 처리한다.

일반 moderation에서는 tombstone을 우선하고, 본문 자체를 남기면 안 되는 개인정보/법적/보안 문제에서는 필요한 범위의 제거를 허용한다.

세부 admin action은 D-17을 따른다.

#### 질문 자동 종료 없음

다음 이유로 질문을 자동 close하지 않는다.

- 답변 수가 많아짐
- 질문자 채택 발생
- 특정 답변이 높은 도움 평가를 받음

채택 이후에도 새 답변을 계속 받을 수 있다.

이는 시간에 따라 변하는 정보를 장기간 축적하기 위한 것이다.

#### 신고 대상

첫 MVP에서 최소한 다음을 신고할 수 있다.

- 질문
- 답변
- 사용자

신고 사유 예:

- 개인정보/민감정보 노출
- 스팸/도배
- 욕설/괴롭힘
- 악의적/허위 콘텐츠
- 운영정책 위반
- 기타

이 예시 목록 자체를 영구 고정 taxonomy로 간주할 필요는 없다.

#### 신고 결과

사용자가 신고했다고 콘텐츠를 자동 숨김/삭제하지 않는다.

흐름: 신고 → moderation queue → 관리자 검토 → 조치 결정

신고 수만으로 자동 제재하지 않는다.

세부 moderation 결과는 D-17을 따른다.

#### 정보가 오래됨과 신고 구분

정보가:

- 오래됨
- 현재와 달라짐
- 사실적으로 부정확하다고 판단됨

이라는 이유는 일반적인 abuse 신고와 구분한다.

정보 유효성/정확성은 D-09를 사용한다.

예: “이 답변은 2028년부터 제도가 바뀌어서 현재와 다릅니다.” → D-09 `지금은 달라요`

“이 답변에 개인정보가 그대로 노출되어 있습니다.” → D-07 신고

#### moderation 방향

가능한 운영 결과의 방향:

- 문제 없음
- 안내/경고
- 숨김
- 필요한 제거
- 활동 제한
- 계정 제한

정확한 admin capability와 accountability는 D-17을 따른다.

#### tombstone

moderation으로 콘텐츠를 일반 사용자에게 숨길 경우 가능하면 존재 흔적을 남긴다.

예: `관리자에 의해 숨겨진 답변입니다.`

대화 맥락과 history를 유지하기 위함이다.

hard delete는 개인정보/법적/보안 등 본문 자체를 남길 수 없는 경우에만 필요한 범위에서 사용한다.

#### 회원 탈퇴와 기존 Q&A

회원이 탈퇴해도 기존 공개 질문/답변은 archive에 남긴다.

기존 공개 attribution도 보존한다.

예: `26학번 · 감자도리 · 탈퇴됨`

탈퇴한 사용자는:

- 로그인 불가
- 기존 콘텐츠 수정 불가
- 새 콘텐츠 작성 불가

email, raw verification proof 등 private data를 공개 attribution에 포함하지 않는다.

#### 탈퇴 후 nickname HUMAN_APPROVED 보완

공개 Q&A attribution에 기존 nickname이 남는 경우 해당 nickname은 다른 사용자가 재사용할 수 없다.

예:

과거 공개 답변: `26학번 · 감자도리 · 탈퇴됨`

이 남아 있다면: 새 사용자가 `감자도리` nickname 사용 불가.

목적: 과거 작성자와 신규 사용자가 동일 nickname으로 표시되어 동일인으로 오인되는 것을 방지한다.

다만 탈퇴 사용자가 공개적으로 보존되는 질문/답변 등 nickname attribution이 필요한 content를 전혀 남기지 않은 경우에는 nickname을 영구 reserved할 필요는 없다.

이 정책은 D-03 nickname uniqueness와 반드시 일관되게 유지한다.

#### 탈퇴와 채택

탈퇴한 답변 작성자의 기존 답변이 채택되어 있었다면 D-10에 따라 채택 유지.

질문 작성자가 탈퇴한 경우 기존 채택도 history로 유지하되 이후 변경할 수 없다.

## D-08 — 답변 유형과 근거

상태: **HUMAN_APPROVED**.

목적: AICHIVE의 답변이 어떤 성격의 근거를 바탕으로 작성되었는지 독자가 쉽게 판단할 수 있게 한다.

답변의 유형은 정확성 점수나 신뢰도 등급이 아니다. 답변이 어떤 종류의 근거에 주로 기반하는지를 나타내는 metadata다.

모든 답변은 작성 시 하나의 “주 답변 유형”을 선택한다.

허용되는 유형은 다음 3개다.

1. 공식자료 기반
2. 직접 경험
3. 개인 의견

### 공식자료 기반

의미:

- 학교, 학과, 수업 운영주체, 사업단, 학생회, 공공기관 등 해당 정보를 공식적으로 안내할 위치에 있는 식별 가능한 주체가 제공한 자료를 근거로 답변한 경우다.
- `공식자료 기반`이라는 라벨 자체가 AICHIVE가 답변 내용의 사실성, 정확성, 최신성을 보증한다는 뜻은 아니다.
- 공식 자료도 오래되었거나 이후 변경될 수 있다.
- 현재성 및 정확성 판단은 D-09와 별도로 다룬다.

최소 요구사항:

- 확인 가능한 근거 이미지 또는 스크린샷 최소 1개 필수.
- 짧은 출처 설명 필수.

출처 설명 예:

- 경북대학교 학사공지
- 전자공학부 공지
- 인공지능전공 공지
- 자연어처리 수업 LMS 공지
- AI부트캠프사업단 안내메일

선택사항:

- 원문 URL
- PDF
- 추가 이미지
- 추가 파일
- 기타 보조 근거

정확한 원문 URL, 문서명, 발행일, PDF 원본 등을 모두 필수로 요구하지 않는다.

공식자료로 보기 어려운 예:

- 친구의 개인 메시지
- 다른 학생의 단순 전언
- 일반 커뮤니티 게시글
- 개인 블로그
- 개인의 기억만을 근거로 한 내용

사용자가 학과사무실 등에 직접 문의하여 들은 내용을 별도의 확인 가능한 공식 자료 없이 전달하는 경우에는 일반적으로 `직접 경험`에 더 가깝다.

근거 이미지/자료가 공개 Q&A에서 다른 사용자에게 표시될 수 있으므로:

- 작성자는 불필요한 개인정보나 민감정보를 가린 뒤 업로드해야 한다.
- 본인뿐 아니라 제3자의 개인정보도 동일하게 보호해야 한다.

### 직접 경험

의미: 작성자가 실제로 경험한 학사행정, 수강, 장학금, 행사, 전공 인정, 학교생활 등의 경험을 바탕으로 답변하는 경우다.

요구사항:

- 별도의 증빙자료는 필수가 아니다.
- 경험 시점은 필수다.

경험 시점은 정확한 날짜까지 강제하지 않는다. 예:

- 2026년
- 2026-2학기
- 2027년 3월

목적은 해당 경험이 어느 시기의 경험인지 후속 사용자가 판단할 수 있게 하는 것이다.

### 개인 의견

의미: 추천, 판단, 해석, 개인적인 조언 등 작성자의 주관적인 의견을 중심으로 작성하는 답변이다.

요구사항:

- 별도 근거자료 필수 아님.
- 경험 시점 필수 아님.

다만 `개인 의견`이라는 라벨을 사실적으로 틀린 내용을 책임 없이 단정하기 위한 우회수단으로 사용한다는 의미는 아니다.

### 공통 규칙

- 하나의 답변은 주 답변 유형 하나만 선택한다.
- 답변 본문 안에 공식자료, 경험, 의견이 함께 들어갈 수는 있다.
- 이 경우 가장 주된 근거 성격을 대표하는 유형 하나를 선택한다.
- 복수 유형을 동시에 라벨로 선택하는 방식은 첫 MVP에서 사용하지 않는다.

유형 지정/변경:

- 답변 작성자가 자신의 답변 유형을 지정한다.
- 답변 작성자는 이후 자신의 답변 유형을 변경할 수 있다.
- 일반 사용자는 다른 사람 답변의 유형을 직접 변경할 수 없다.
- 관리자가 임의로 다른 유형으로 바꾸는 것을 기본 moderation 동작으로 하지 않는다.
- 잘못된 유형 표기나 조작된 근거가 의심되는 경우에는 신고/moderation 흐름을 사용한다.

revision:

- 답변 유형 변경
- 근거 이미지 변경
- 출처 설명 변경
- 중요한 근거자료 변경

등 실제 저장 내용에 영향을 주는 변경은 새 revision으로 기록한다. 오타·표현 변경도 동일한 revision 경계를 사용하며, 정규화 후 동일한 재저장은 새 revision을 만들지 않는다.

회원 인증과 답변 유형은 별개다.

예: `26학번 · 감자도리`의 회원 인증 표시는 “이 사람이 AICHIVE 인증 회원”이라는 뜻이고, `공식자료 기반`은 “이 답변이 공식자료를 근거로 작성되었다”는 뜻이다.

관리자, 학생회, 선배, 인증회원이라는 이유만으로 그 사람이 작성하는 답변이 자동으로 공식자료 기반이 되지 않는다.

D-07에서 일반적인 파일 첨부 기능을 첫 MVP Q&A 필수 기능으로 두지 않았더라도, D-08의 답변 근거자료 첨부는 명시적인 예외로 허용한다.

## D-09 — 정보 현재성·정확성 평가

상태: **HUMAN_APPROVED**.

목적: 오래된 정보를 단순 삭제하지 않고 과거 기록으로 보존하면서, 현재 사용자가 “이 정보가 지금도 적용되는지” 판단할 수 있도록 한다.

D-09는 답변 전체의 좋아요/싫어요가 아니다. 답변에 포함된 정보의 현재성 및 사실 정확성을 평가하는 별도의 축이다.

### 정보 상태 평가

허용되는 평가는 정확히 다음 3개다.

1. 현재도 유효해요
2. 지금은 달라요
3. 내용이 부정확해요

기존 후보였던 `확인이 필요해요`는 제외한다.

### 현재도 유효해요

의미: 평가자가 확인하는 현재 시점에도 해당 정보가 적용되는 것으로 판단한다.

이는 AICHIVE의 공식 검증이나 영구적 사실 인증이 아니다.

### 지금은 달라요

의미: 과거에는 유효했을 가능성이 있으나, 현재는 규정, 절차, 상황, 운영 방식 등이 변경되어 더 이상 그대로 적용되지 않는다고 판단한다.

`지금은 달라요`와 `내용이 부정확해요`는 반드시 구분한다.

예: 2026년 당시 이메일 신청이 실제 방식이었으나 2028년부터 포털 신청으로 바뀐 경우: → 지금은 달라요

### 내용이 부정확해요

의미: 시간이 지나 변경된 문제와 별개로, 답변 내용 자체에 사실 오류나 잘못된 정보가 있다고 판단한다.

예: 2026년 당시에도 1학년부터 신청 가능한 제도를 “3학년부터만 가능하다”고 잘못 설명한 경우: → 내용이 부정확해요

### 적용 대상

D-08의 모든 답변 유형에 D-09 평가 기능을 동일하게 제공한다.

- 공식자료 기반
- 직접 경험
- 개인 의견

개인 의견 답변이라도 D-09 UI를 숨기지 않는다. 평가할 필요가 없다고 판단하는 사용자는 평가를 남기지 않으면 된다.

### 평가 권한

- 인증 회원만 D-09 평가를 남길 수 있다.
- Guest 및 미인증 회원은 공개된 평가 결과를 볼 수 있지만 직접 평가할 수 없다.
- 답변 작성자는 자기 답변에 D-09 평가를 남길 수 없다.

### 사용자당 평가 규칙

한 사용자는 한 답변의 현재 revision에 대해 현재 평가 하나만 가진다.

동시에:

- 현재도 유효해요
- 지금은 달라요

등을 여러 개 선택할 수 없다.

사용자는 자신의 평가를 이후 변경할 수 있다.

예: 현재도 유효해요 → 이후 제도 변경 확인 → 지금은 달라요

사용자는 자신의 평가를 취소하여 `평가 없음` 상태로 돌아갈 수도 있다.

### 평가 시점

모든 평가에는 실제 평가 시점이 시스템 내부적으로 기록되어야 한다.

정확한 timestamp를 내부적으로 기록하는 방향이다.

그러나 일반 사용자 UI에서 모든 개별 평가의 날짜를 한 줄씩 나열하지 않는다.

일반 화면에서는 상태별로:

- 현재 활성 평가 수
- 해당 상태를 현재 선택하고 있는 활성 평가들의 가장 최근 선택 시점

을 보여준다.

예: 현재도 유효해요 12 · 최근 2028.05 지금은 달라요 8 · 최근 2028.06 내용이 부정확해요 1 · 최근 2028.02

### `지금은 달라요`의 시간 정보

`지금은 달라요`에는 정보 변화 추적 가치가 있으므로:

- 첫 변경 제보 시점
- 최근 변경 제보 시점

을 추적할 수 있다.

예: 첫 변경 제보: 2028.03 최근 변경 제보: 2028.06

중요: 이 날짜는 실제 제도/정보가 변경된 날짜가 아니다. 사용자가 처음 또는 최근에 “현재와 다르다”고 평가한 시점이다.

따라서 UI에서도: `변경일: 2028.03` 같이 표현해서는 안 된다.

`첫 변경 제보` `최근 변경 제보` 처럼 의미를 명확하게 표현한다.

### 평가 변경·취소 후 시각 (2026-10-10 HUMAN_APPROVED, Issue #23 B안)

현재 평가 현황과 과거 변경 제보 이력은 별도로 계산하고 표시한다.

- 각 상태의 현재 평가 수는 해당 answer revision의 활성 선택 수다.
- 상태별 최근 평가 시각은 그 상태를 현재 선택하고 있는 활성 평가들의 해당 상태 선택 시각 중 최댓값이다. 다른 상태로 변경하거나 취소하면 기존 상태의 최근 시각을 다시 계산한다. 활성 평가가 0건이면 NULL이며 UI에 최근 시각을 표시하지 않는다.
- `첫 변경 제보`와 `최근 변경 제보`는 해당 revision에서 실제로 `지금은 달라요`를 선택한 전체 과거 이벤트 시각의 최솟값/최댓값이다. 이후 변경·취소하더라도 이 제보 시각을 보존한다.
- 취소 이벤트는 새로운 변경 제보가 아니다. 동일 상태의 no-op 또는 동일 요청 replay는 새로운 평가 이벤트나 평가·제보 시각을 생성하지 않는다.
- 모든 집계·시각은 revision별로 독립적이다. 새 revision은 현재 평가 수 0과 평가·제보 시각 NULL에서 시작하며 이전 revision의 평가·시각은 보존한다.
- 탈퇴 전에 정상적으로 남긴 활성 평가와 그 선택 시각은 탈퇴 후에도 유지한다. D-10 채택, D-11 도움 평가, 기존 수정 이력 정책은 변경하지 않는다.

예: T1에 `지금은 달라요`, T2에 `현재도 유효해요`로 변경, T3에 취소하면 현재 세 평가 수는 모두 0이고 상태별 최근 시각은 모두 NULL이다. 변경 제보 이력에는 첫/최근 변경 제보 T1이 남는다. 이 이력은 실제 학교 제도 변경일을 의미하지 않는다고 명시한다.

### 평가자 identity

일반 사용자에게 누가 어떤 D-09 평가를 남겼는지는 공개하지 않는다.

예: `26학번 감자도리 → 지금은 달라요` 같은 공개 목록을 제공하지 않는다.

단, 시스템 내부에서는 사용자와 평가 관계를 유지해야 한다. 이는:

- 사용자당 평가 하나 보장
- 평가 변경/취소
- 악용 조사

등을 위해 필요하다.

관리자가 이 정보를 어느 범위까지 볼 수 있는지는 D-17 관리 권한 정책에 따른다.

### 평가자 탈퇴와 역사적 평가 보존 (HUMAN_APPROVED 보완)

D-09의 정보 유효성/정확성 평가에 다음 edge-case 정책을 추가한다.

평가자가 이후 회원 탈퇴하더라도,
탈퇴 전에 정상적으로 남긴 기존 D-09 평가는
해당 answer revision의 역사적 평가로서 유지한다.

#### 기본 원칙

예:

사용자 A가 인증 회원 상태에서 답변 v1에

`지금은 달라요`

평가를 남김.

이후 사용자 A가 탈퇴.

결과:

- 해당 D-09 평가는 자동 삭제하지 않는다.
- 해당 revision의 집계에서도 자동 차감하지 않는다.
- 기존 평가 시점도 역사적 평가 기록으로 유지한다.

#### 이유

D-09 평가는 해당 시점에 실제 인증 회원이 남긴 정보상태 판단의 기록이다.

사용자가 이후 탈퇴했다는 이유만으로
과거에 유효하게 남긴 평가까지 소급해서 없애면
과거 정보상태 집계와 변화 추적 기록이 달라질 수 있다.

이는 D-11에서 탈퇴자의 기존 도움 평가를 유지하는 원칙과도 일관된다.

#### 공개 identity

기존 D-09 정책을 유지한다.

일반 사용자에게는 원래부터
누가 어떤 D-09 평가를 남겼는지 공개하지 않는다.

따라서 평가자가 탈퇴하더라도
일반 사용자 UI에 탈퇴 평가자의 nickname/identity를 새로 공개하지 않는다.

#### privacy / internal linkage

이번 Product Spec에서는 다음 구현 세부사항을 임의로 확정하지 마라.

- 탈퇴 후 evaluation record가 account ID와 exact하게 어떻게 연결되는지
- 어느 시점에 pseudonymize/unlink하는지
- 평가 악용 조사 목적의 내부 identifier 보존 기간
- exact database foreign-key design

제품 정책으로 확정하는 것은:

`탈퇴를 이유로 기존의 정상 D-09 평가를 집계와 revision history에서 자동 삭제하지 않는다.`

까지다.

개인정보 연결 방식과 retention implementation은
후속 privacy/database/security design에서 정한다.

#### 평가 악용과 구분

탈퇴 평가 유지가 다음을 의미하지는 않는다.

- 조작된 평가를 절대 삭제할 수 없음
- 다중계정 투표를 유지해야 함
- 관리자 moderation을 금지함

투표 조작, 다중계정, 악용 등이 별도로 확인된 경우의 평가 무효화는
D-17 moderation/accountability 영역에서 다룬다.

즉:

정상 평가 + 이후 탈퇴
→ 유지

악용이 확인된 평가
→ 별도 moderation 가능

#### revision과 관계

2026-10-10 승인된 공통 revision 정책을 적용한다.

실제 저장 내용 변경으로 새 revision이 생성되면:

이전 revision
→ 기존 D-09 평가 보존

새 current revision
→ 새 D-09 집계 시작

이후 과거 평가자가 탈퇴하더라도
이전 revision에 귀속된 정상 D-09 평가를 소급 삭제하지 않는다.

### 평가 근거

D-09 평가를 남길 때 이유, 이미지, URL 등의 추가 근거를 필수로 요구하지 않는다.

평가 참여 장벽을 낮게 유지한다.

향후:

- 추가 설명
- 근거 링크
- 근거 이미지

등을 선택적으로 제공할 수 있게 확장할 수 있으나 첫 MVP 필수요건으로 고정하지 않는다.

### revision과 D-09

답변의 실제 저장 내용 변경으로 새 revision이 생성되면, 기존 D-09 평가는 이전 revision에 귀속된 상태로 보존한다.

새 현재 revision의 D-09 평가는 새 집계로 시작한다.

예: v1: “신청은 이메일로 합니다.” 지금은 달라요 15

작성자가 내용 자체를 최신 방식으로 수정하여 v2 생성: “2028년부터 포털에서 신청합니다.”

v2의 현재 D-09 집계는 새로 시작한다. v1의 평가 15개는 삭제하지 않고 과거 revision history와 함께 보존한다.

오타·맞춤법·표현 수정도 새 revision의 평가를 0부터 시작한다. 정규화 후 동일한 재저장은 기존 revision과 평가를 유지한다. 새 평가는 현재 revision에만 허용하며 과거 revision은 내용과 평가 집계의 열람만 허용한다. D-09 구현은 별도 task로 진행한다.

### D-09와 다른 시스템 관계

D-09는 D-10 채택과 독립적이다.

예: 질문자 채택 + 지금은 달라요 20

동시에 존재할 수 있다.

D-09 결과 때문에 채택을 자동 취소하지 않는다.

D-09는 D-11 도움 평가와도 독립적이다.

예: 도움돼요 + 지금은 달라요

동시에 가능하다.

D-09 평가 때문에 D-11 평가를 자동 생성하거나 변경하지 않는다.

D-09는 D-07 신고와도 별개다.

정보가 오래되거나 틀린 것: → D-09

욕설, 개인정보, 스팸, 악의적 운영규칙 위반: → D-07 신고/moderation

### 자동 조치 금지

D-09 평가 수만으로 다음을 자동 수행하지 않는다.

- 답변 삭제
- 답변 숨김
- 질문 종료
- 작성자 제재
- 채택 해제
- D-11 평가 변경

D-09는 커뮤니티가 정보를 판단할 수 있도록 제공하는 신호다.

### 관리자 확인

관리자가 충분한 근거를 확인한 경우: `변경 확인됨` 같은 별도의 관리자 확인 상태를 부여할 수 있다.

그러나:

- 이 기능은 선택적인 보조 기능이다.
- 모든 `지금은 달라요` 평가를 관리자가 검토할 의무는 없다.
- 관리자 확인이 없어도 D-09 시스템은 정상적으로 작동한다.
- 관리자 확인 상태의 권한/감사/해제는 D-17과 연결한다.

## D-10 — 질문자 채택

상태: **HUMAN_APPROVED**.

채택의 의미: 채택 답변은 객관적 “정답”이나 AICHIVE의 정확성 인증이 아니다.

정의: “질문 작성자가 자신의 질문에 가장 도움이 되었다고 선택한 답변”

사용자 UI에서는 의미를 명확히 하기 위해: `질문자 채택` 으로 표현한다.

### 채택 권한

- 질문 작성자만 자신의 질문에 답변을 채택할 수 있다.
- 한 질문에 현재 활성 채택 답변은 최대 1개다.
- 질문 작성자는 자신이 직접 작성한 자기 답변도 채택할 수 있다.

자기 답변 채택을 허용하는 이유: 질문자가 이후 스스로 문제를 해결하고 그 해결 방법을 답변으로 남길 수 있기 때문이다.

채택은 제3자 검증의 의미가 아니므로 자기 답변 채택과 모순되지 않는다.

### 채택 변경/취소

질문 작성자는:

- 아직 아무 답변도 채택하지 않을 수 있다.
- 한 답변을 채택할 수 있다.
- 이후 다른 답변으로 채택을 변경할 수 있다.
- 채택 자체를 취소할 수 있다.

과거 채택 및 변경 기록은 보존한다.

### 질문 lifecycle

답변이 채택되어도 질문은 닫히지 않는다.

- 추가 답변 계속 허용
- 채택 후 새 답변 가능
- 답변 수 제한 없음

이는 D-07의 장기 지식 아카이브 원칙을 유지하기 위한 것이다.

### 표시 및 위치

현재 채택된 답변은 다른 답변보다 위에 고정한다.

예: 질문 → 질문자 채택 답변 → 나머지 답변 목록

채택 답변이 커뮤니티에서 가장 높은 평가를 받았다는 뜻은 아니다.

### 채택 후 답변 수정

채택된 답변이 이후 수정되더라도 채택 자체를 자동 해제하지 않는다.

대신:

- 채택 이후 답변 내용이 변경되었음을 표시할 수 있어야 한다.
- 채택 당시의 답변 revision을 보존한다.
- 현재 revision도 별도로 보존한다.

예: 질문자 채택 수정됨 · 채택 이후 내용이 변경되었습니다.

현재 revision과 채택 당시 revision이 다르면 오타·표현 수정도 변경 사실을 표시한다. 정규화 후 동일한 재저장은 이 표시를 새로 만들지 않는다. 채택 당시 내용은 일반 공개가 허용되는 동안 확인할 수 있어야 하며, Issue #25 PG-4의 숨김은 현재·채택 당시 revision 모두의 일반 공개 접근을 차단한다.

### D-09와 관계

채택된 답변에:

- 지금은 달라요
- 내용이 부정확해요

평가가 많이 쌓여도 채택을 자동 해제하지 않는다.

예: 질문자 채택 + 현재 정보와 다르다는 최근 제보 있음

동시에 표시할 수 있다.

채택은 과거 질문자의 선택이라는 정보이고, D-09는 현재성/정확성에 대한 커뮤니티 평가이므로 서로 다른 정보다.

### D-11과 관계

채택과 도움 평가는 독립적이다.

예: 답변 A: 질문자 채택 도움돼요 3

답변 B: 도움돼요 50

가능하다.

질문자의 선택과 전체 커뮤니티의 도움 평가는 서로 다른 신호다.

### moderation

현재 채택 답변이 moderation으로 숨김 또는 제거된 경우:

- 일반 사용자에게 활성 채택 답변으로 정상 노출하지 않는다.
- 과거 채택 기록 자체는 history에 보존한다.

콘텐츠가 이후 복구되는 경우 과거 기록을 통해 필요한 상태 복구가 가능하도록 역사 기록을 보존한다.

### 탈퇴

답변 작성자가 탈퇴:

- 기존 답변 유지
- 기존 채택 유지
- D-07의 `탈퇴됨` attribution 규칙 적용

질문 작성자가 탈퇴:

- 기존 채택 상태 유지
- 해당 채택은 과거 질문자가 선택한 기록으로 보존
- 탈퇴 후 질문자가 다시 채택을 변경하거나 취소할 수는 없음

## D-11 — 답변 전체의 도움 평가

상태: **HUMAN_APPROVED**.

목적: D-11은 답변 전체가 사용자에게 얼마나 도움이 되었는지를 평가한다.

D-09의 “정보가 현재 맞는가?”와 다른 축이다.

### 평가 옵션

정확히 다음 2개를 사용한다.

1. 도움돼요
2. 도움되지 않았어요

의미: 답변의

- 질문 관련성
- 설명의 이해하기 쉬움
- 구체성
- 실용성
- 실제 활용 가능성
- 전반적인 답변 품질

등을 종합해서 해당 답변이 도움이 되었는지를 평가한다.

이는 단순한 사실 정확성 평가가 아니다.

### 평가 대상

첫 MVP에서는 답변만 D-11 평가 대상이다.

질문 자체에 좋아요/싫어요를 붙이지 않는다.

질문에 대한 `나도 궁금해요` 등의 기능이 필요하면 별도 후속 정책으로 다룬다.

### 평가 권한

- 인증 회원만 D-11 평가 가능.
- Guest/미인증 회원은 평가 결과 열람 가능.
- 답변 작성자는 자기 답변에 D-11 평가를 남길 수 없다.

자기 질문에 자기 답변 작성 및 자기 답변 채택은 D-10에서 허용되지만, 자기 답변에 `도움돼요`를 누르는 것은 허용하지 않는다.

### 사용자당 평가

한 사용자는 하나의 답변 current revision에 대해:

- 도움돼요

또는

- 도움되지 않았어요

중 현재 평가 하나만 가진다.

평가 변경 가능.

예: 도움돼요 → 도움되지 않았어요

평가 취소 가능: → 평가 없음

### 표시

일반 사용자에게:

- 도움돼요 수
- 도움되지 않았어요 수

를 각각 보여준다.

단순 순점수 하나로 합치지 않는다.

예: 도움돼요 24 도움되지 않았어요 3

를: 점수 +21

하나로만 표현하지 않는다.

### 평가자 공개

누가 도움돼요/도움되지 않았어요를 눌렀는지는 일반 사용자에게 공개하지 않는다.

내부적으로는 사용자별 평가 관계를 유지한다.

### D-09와 관계

D-11과 D-09는 완전히 독립적이다.

가능한 조합:

도움돼요 + 지금은 달라요

의미: 답변은 유용했지만 현재 제도가 바뀌었다.

도움되지 않았어요 + 현재도 유효해요

의미: 내용은 현재 적용되지만 답변 자체는 별로 도움이 되지 않았다.

도움돼요 + 내용이 부정확해요

도 논리적으로 가능하다.

한 평가를 다른 평가로 자동 변환하지 않는다.

### D-10과 관계

채택 답변이라고:

- 도움돼요 자동 추가 X
- 평가 우대 X

도움돼요가 가장 많은 답변이라고:

- 자동 채택 X

채택은 질문자 선택, D-11은 전체 커뮤니티의 도움 평가다.

### 신고와 관계

도움되지 않았어요가 많이 쌓여도:

- 자동 신고
- 자동 숨김
- 자동 삭제
- 자동 사용자 제재

하지 않는다.

운영규칙 문제는 D-07 신고를 사용한다.

### revision

답변의 실제 저장 내용이 변경되어 새 revision이 되는 경우:

- 기존 D-11 평가는 이전 revision과 함께 보존
- 현재 revision의 D-11 집계는 새로 시작

예: v1: 도움돼요 20 도움되지 않았어요 2

수정 후 v2: 도움돼요 0 도움되지 않았어요 0

v1의 내용·근거·평가는 공개 history에서 보존한다. 현재 답변에도 수정된 답변임과 이전 버전 평가를 확인할 수 있다는 안내를 제공한다.

오타·표현 수정도 새 revision의 평가를 0부터 시작한다. 정규화 후 동일한 재저장은 기존 revision과 평가를 유지한다. 새 평가·변경·취소는 현재 revision에만 허용하며 과거 revision은 평가 집계 열람만 허용한다. 작성자의 오타 수정 선언이나 AI 의미 판별을 사용하지 않는다.

이 정책은 작은 수정으로 현재 부정 평가를 초기화하는 악용 가능성이 있다. 과거 평가를 history에서 숨기지 않고 현재 답변에 이전 평가 안내를 제공한다. 신고·관리자 검토 등 추가 대응은 별도 승인 범위이며 D-11이 자동 제재를 만들지 않는다.

### 답변 정렬

D-10의 현재 채택 답변은 항상 최상단에 고정한다.

그 아래 일반 답변들의 기본 정렬: `최신순`

사용자가 선택 가능한 추가 정렬: `도움돼요 많은 순`

첫 MVP에서는 최신순을 default로 한다.

이유: AICHIVE의 학사/행정/학교 정보는 시간에 따라 변경될 가능성이 높으므로 과거에 높은 도움 평가를 축적한 오래된 답변이 항상 위에 고정되는 것을 피한다.

### 탈퇴

평가자가 이후 탈퇴하더라도 과거 D-11 평가는 집계에서 유지한다.

이는 당시 실제 사용자 반응의 역사적 기록으로 본다.

단, 투표 조작, 다중계정 등 평가 악용이 확인된 경우의 관리자 무효화 정책은 D-17 moderation/accountability 영역에서 다룬다.

### reputation

첫 MVP에서는 D-11 평가를:

- 사용자 점수
- 레벨
- 등급
- 자동 권한
- 제재 점수

등 reputation system으로 사용하지 않는다.

## D-12 — 공지 구독과 피드

상태: **HUMAN_APPROVED**.

목적: AICHIVE가 지원하는 여러 공식 공지 출처 중 사용자가 필요한 출처를 구독하고, 구독한 공지를 하나의 개인 피드에서 볼 수 있게 한다.

### 신규 회원 기본 구독

AICHIVE의 주요 대상이 경북대학교 전자공학부 인공지능전공 학생이므로, 신규 로그인 회원은 최초 상태에서 다음 4개 출처를 기본 구독한다.

1. 경북대학교 공지
2. 경북대학교 학사공지
3. 전자공학부 공지
4. 전자공학부 인공지능전공 공지

이는 초기값이지 강제 구독이 아니다.

사용자는 가입 이후 네 출처 중 일부 또는 전부를 자유롭게 구독 해제할 수 있다.

### 기본 구독 세트 관리

관리자는 향후 신규 회원에게 적용되는 기본 구독 출처 세트를 변경할 수 있다.

예: 기존: A, B, C, D

관리자가 향후: A, B, C, D, E

로 변경 가능.

중요: 관리자가 기본 구독 출처 세트를 변경하더라도 기존 회원의 실제 구독 목록을 자동으로 변경하지 않는다.

변경된 기본값은 이후 신규 회원의 초기값에 적용한다.

기존 사용자에게 새로운 출처를 자동 구독시키지 않는다.

### 사용자 구독 관리

로그인 회원은:

- 기본 출처 구독 해제 가능
- 다른 지원 출처 추가 구독 가능
- 이후 자유롭게 구독/구독해제 가능

프로필 변경:

- 학번
- 기타 프로필 정보

등이 바뀌었다고 기존 subscription을 자동 변경하지 않는다.

프로필 정보는 향후 추천에 활용될 수 있지만, 추천과 실제 subscription mutation은 구분한다.

### 공지 정보구조

공지 관련 핵심 사용자 UI는 다음 구조를 사용한다.

1. 내 공지
2. 전체 공지
3. 별도 출처 관리 화면

### 내 공지

로그인 회원의 기본 공지 진입 화면이다.

현재 사용자가 실제로 구독 중인 출처의 공지만 보여준다.

AICHIVE가 추천한다는 이유만으로 구독하지 않은 출처의 공지를 `내 공지` 안에 몰래 섞지 않는다.

### 전체 공지

AICHIVE가 현재 지원하는 모든 공개 공지 출처의 공지를 탐색할 수 있는 화면이다.

내가 구독하지 않은 출처도 볼 수 있다.

사용자는 필요할 때:

- 검색
- 출처 탐색

등을 통해 전체 공지를 확인할 수 있다.

구체적인 filter UI는 후속 UX에서 정할 수 있다.

### 출처 관리

출처 목록과 구독 상태를 관리하는 별도 화면이다.

예: 구독 중

- 경북대학교 공지
- 전자공학부 인공지능전공 공지

기타 지원 출처

- AI부트캠프사업단
- 취업 관련 공지

등

D-13의 `새 출처 요청` 기능도 여기에서 자연스럽게 연결할 수 있다.

### Guest

Guest:

- 전체 공개 공지 열람 가능
- 전체 공지 탐색 가능
- 개인 subscription 저장 불가

구독하려는 경우 로그인 필요 안내가 가능하다.

### 미인증 회원

로그인했지만 학생/member verification이 아직 완료되지 않은 사용자도:

- 구독 가능
- 구독 해제 가능
- 내 공지 사용 가능

공지 구독을 위해 학생 인증을 강제하지 않는다.

### 구독과 알림

출처 구독은: “해당 출처 공지를 내 공지에 포함한다” 는 의미다.

구독했다고:

- push
- email
- PWA notification

등이 자동 활성화된다는 뜻이 아니다.

알림은 별도의 후속 기능/설정으로 취급한다.

### 새 출처 등록

관리자가 새로운 출처를 지원하기 시작해도 기존 사용자에게 자동 구독시키지 않는다.

사용자가 직접 선택한다.

### 출처 상태

사용자 관점의 출처 상태는 최소한 다음을 구분한다.

1. 활성
2. 일시 중단
3. 지원 종료

활성: 정상적으로 새 공지를 수집/제공하는 상태.

일시 중단: 현재 새 공지 수집이 정상적으로 진행되지 않는 상태.

이 경우:

- 기존 구독 유지
- 과거 수집 공지 유지
- 복구 후 사용자 재구독 불필요

지원 종료: AICHIVE가 앞으로 해당 출처의 새 공지를 지원하지 않는 상태.

이 경우:

- 과거 공지는 보존
- 과거 공지 검색/열람 가능
- 신규 구독은 불가
- 기존 구독자는 지원 종료임을 알 수 있어야 함

### 출처 URL 변경

동일한 실제 출처가 URL만 변경된 경우:

- 출처 identity는 동일
- 기존 구독 유지

예: 인공지능전공 공지 홈페이지가 새 URL로 이전.

반면 기존 출처가 사라지고 별개의 새로운 기관/출처가 생긴 경우:

- 자동 구독 이전하지 않는다.

### 공지 정렬

공지 피드는 기본적으로 최신 게시 정보가 먼저 보이는 방향을 사용한다.

구체적인 원문 게시시간/fallback 처리 등은 기술 설계에서 정할 수 있다.

### 강제 공지 삽입

외부 출처의 특정 공지가 중요하다는 이유로 사용자가 구독하지 않은 출처의 공지를 `내 공지`에 강제 삽입하지 않는다.

AICHIVE 자체:

- 서비스 점검
- 정책 변경
- 계정 관련 안내

등 서비스 운영 공지는 외부 공지 subscription과 별개의 시스템으로 취급한다.

## D-13 — 공지 출처 요청

상태: **HUMAN_APPROVED**.

목적: 사용자가 원하는 공지 출처가 AICHIVE 지원 목록에 없을 때 새 출처의 추가를 운영자에게 요청할 수 있게 한다.

중요: `출처 요청` ≠ `사용자 URL 즉시 등록` ≠ `사용자 URL 자동 크롤링`

### 요청 가능 사용자

인증 회원만 새 공지 출처를 요청할 수 있다.

Guest 또는 미인증 회원은:

- 지원 출처 열람 가능
- 로그인 회원이면 기존 출처 구독 가능

하지만 새 출처 추가 요청은 인증 회원에게만 허용한다.

### 요청 가능한 출처

첫 MVP의 기본 범위: AICHIVE 사용자에게 반복적으로 공지성 정보를 제공하고, 운영주체가 식별 가능하며, 공개적으로 접근 가능한 출처.

예:

- 경북대학교 부서
- 단과대학
- 학부/학과
- 사업단
- 센터
- 학생회 공식 공지
- 장학/취업 관련 공식 기관
- 기타 AI전공 학생에게 지속적으로 유용한 공개 공지 채널

### 첫 MVP 기본 제외 대상

- 로그인해야만 접근 가능한 개인 페이지
- 개인별 학교 포털 화면
- 개인 블로그
- 일반 커뮤니티 게시판
- 개인 SNS
- 단체 카카오톡방 등 사적 채널
- 단일 공지 게시글 하나

출처 요청은 기본적으로: “이 게시물 하나 추가해주세요” 가 아니라 “이 공지 출처를 지속적으로 지원해주세요” 라는 의미다.

### 요청 입력

필수:

- 출처 이름
- 관련 URL
- 추가를 원하는 이유

선택:

- 참고사항

사용자에게:

- CSS selector
- 크롤링 주기
- 기술적 parser 정보

등을 요구하지 않는다.

### 사용자 입력 URL의 의미

사용자가 입력한 URL은 참고 후보다.

관리자가 실제 지원 과정에서:

- 정확한 공지 목록 URL
- 출처 이름
- 접근 방식

등을 다시 검토/정제할 수 있다.

사용자 제출 URL을 그대로 production source로 신뢰하지 않는다.

### 자동 접근 금지

사용자가 URL을 제출했다고:

- 서버가 즉시 URL 접근
- 자동 fetch
- 자동 scraping
- 자동 crawler 등록

하지 않는다.

반드시 관리자의 검토 및 승인 절차를 거친다.

### 중복 확인

새 요청 제출 전에 가능한 범위에서:

- 이미 지원 중인 출처
- 기존 출처 요청

과의 중복을 확인한다.

동일 URL 등 확실한 중복은 새 요청 생성을 막거나 기존 요청으로 유도할 수 있다.

이름만 비슷한 경우에는 임의로 동일 출처라고 확정하지 않는다.

### 요청 상태

사용자-facing 상태는 다음 4개다.

1. 검토 중
2. 지원 예정
3. 지원됨
4. 반려됨

검토 중: 사용자가 요청을 제출했고 아직 운영자가 결론을 내리지 않음.

지원 예정: 관리자가 AICHIVE에서 지원하기 적절하다고 판단했으나, 실제 수집/등록 준비가 아직 끝나지 않음.

지원됨: 실제 AICHIVE 지원 출처로 등록되어 사용자가 구독 가능.

반려됨: 현재 AICHIVE에서 지원하지 않기로 결정.

### `지원 예정` 분리 이유

관리자의 product/operation 승인과 실제 기술적 지원 완료는 동일하지 않다.

따라서 단순 `승인됨` 하나로 합치지 않는다.

`지원 예정` → 실제 등록/검증 → `지원됨`

과정을 구분한다.

### 반려

반려된 경우 사용자에게 최소한 반려 사유를 제공한다.

예:

- 이미 동일 출처 지원 중
- 로그인 필수 페이지
- 단일 게시물 요청
- 안정적 지원이 어려운 출처

등

### 요청 현황 공개

다른 인증 회원도 출처 요청 현황을 확인할 수 있다.

공개 가능 정보 예:

- 출처 이름
- 상태
- 요청 시점
- 공개 가능한 반려/처리 사유

그러나 요청자의 identity는 일반 사용자에게 공개하지 않는다.

요청자의 닉네임/학번대를 공개 목록에 표시하지 않는다.

### 출처 요청 투표

`나도 필요해요` `요청 추천`

등 별도 투표 시스템은 첫 MVP에 넣지 않는다.

### 관리자 판단 요소

관리자는 최소한 다음을 고려할 수 있다.

- AICHIVE 사용자와의 관련성
- 운영주체 식별 가능성/신뢰성
- 공개 접근 가능 여부
- 일회성이 아니라 지속적으로 공지가 발생하는지
- 기술적으로 안정적으로 지원 가능한지
- 이용정책/접근정책/운영상 문제
- 기존 출처와 중복 여부
- 유지보수 비용

승인 기준을 단순 인기투표로 두지 않는다.

### 관리자 정제

관리자는 사용자 요청 내용을 실제 출처 등록에 맞게 정제할 수 있다.

예: 사용자 요청 이름: “경북대 장학”

실제 등록: “경북대학교 장학 관련 공식 공지”

같이 명확하게 정리 가능.

실제 지원 출처 record와 사용자 source-request record는 개념적으로 구분한다.

### 지원 완료 후 구독

요청한 출처가 `지원됨` 상태가 되어도 요청자를 자동 구독시키지 않는다.

요청자는 일반 사용자와 동일하게 직접 `구독하기`를 선택한다.

### 요청 취소

상태가 `검토 중`일 때:

- 요청자가 자신의 요청을 취소할 수 있다.

관리자가 이미 `지원 예정`으로 결정한 뒤:

- 요청자가 요청을 취소하더라도 지원 결정이 자동 철회되지는 않는다.

이 시점부터는 개별 사용자의 요청을 넘어 AICHIVE 운영 결정이 되었기 때문이다.

### 요청자 탈퇴

요청자가 탈퇴하더라도 기존 출처 요청 자체는 자동 삭제하거나 취소하지 않는다.

다른 사용자에게도 가치 있는 요청일 수 있기 때문이다.

## D-14 — 교과목 데이터 출처·입력

상태: **DEFERRED**.

D-14는 UNDECIDED가 아니다.

첫 MVP에서 시간표 기능 자체가 제외되었기 때문에 의도적으로 후속 단계로 미룬 Product Decision이다.

첫 MVP:

- 개인 시간표 구현하지 않음
- 관련 course-data integration을 첫 MVP requirement로 두지 않음

실제 시간표 기능을 구현하기 전에 별도로 결정해야 할 것:

- 허용된 교과목 데이터 출처
- 직접 입력 방식 여부
- 데이터 범위
- 최소 필드
- 수정/정정 방식
- 데이터 미제공 시 동작
- 업데이트 정책

현재 시점에는:

- 사용 가능한 공식 API가 있다고 가정하지 않는다.
- 사용할 수 있는 dataset permission이 있다고 가정하지 않는다.
- scraping permission이 있다고 가정하지 않는다.

따라서 이러한 전제를 기반으로 implementation을 시작하지 않는다.

## D-15 — 시간표 privacy·공유

상태: **DEFERRED**.

D-15도 UNDECIDED가 아니다.

개인 시간표 기능이 첫 MVP 범위 밖이므로 시간표 privacy/sharing 정책 역시 구현 전에 별도로 결정한다.

후속 구현 전에 최소한 결정해야 할 내용:

- 시간표 기본 공개/비공개 상태
- 다른 사용자에게 공유할 수 있는지
- 공유 대상
- 공유 링크 또는 audience 개념
- 공유 철회
- 수정
- 삭제
- 회원 탈퇴 시 처리
- 다른 사용자가 편집할 수 있는지
- 공개되는 필드 범위

첫 MVP에서는 이러한 기능을 구현하지 않는다.

## D-16 — Q&A 시간표 snapshot

상태: **DEFERRED**.

D-16 역시 UNDECIDED가 아니다.

Q&A에 개인 시간표 snapshot을 첨부하는 기능은 첫 MVP 범위 밖이다.

후속 구현 전에 별도로 결정해야 할 내용:

- snapshot에 포함되는 시간표 정보
- 개인/민감 정보 마스킹
- 공개 audience
- Q&A 공개와 timetable 공개의 동의 분리
- 원본 시간표 변경 후 snapshot 동작
- snapshot 삭제
- 공유 취소
- 질문 삭제/숨김과의 관계
- 회원 탈퇴 시 처리

중요: 공개 Q&A를 작성했다는 이유만으로 개인 시간표 공개에 동의한 것으로 간주하지 않는다.

## D-17 — 관리자 capability와 책임

상태: **HUMAN_APPROVED**.

목적: AICHIVE 운영에 필요한 관리자 기능을 제공하되, `관리자`라는 하나의 blanket role이 모든 비공개 데이터와 모든 작업에 접근하는 구조를 피한다.

### capability 기반

관리 권한은 명시적인 capability를 기반으로 한다.

개념적인 최소 관리 영역:

1. 회원 관리
2. 인증 심사
3. Q&A moderation
4. 공지 출처 관리
5. D-09 정보상태 관리자 확인
6. 관리자 권한 관리

한 관리자가 여러 capability를 동시에 가질 수 있다.

모든 관리자가 모든 capability를 가져야 하는 것은 아니다.

### 인증 심사

verification raw proof는 민감 데이터다.

학생증/학사 화면/입학 관련 증빙 등 raw verification proof는:

- Verification Reviewer capability가 있는 관리자만
- 실제 인증 심사 목적 범위에서

접근한다.

Q&A moderation 관리자나 공지 출처 관리자라는 이유만으로 verification proof를 볼 수 있어서는 안 된다.

### 인증 취소와 운영 제재 구분

인증 여부는: “이 사용자가 AICHIVE의 membership verification 기준을 충족했는가” 에 대한 상태다.

운영 제재는: “이 사용자의 서비스 사용 행동에 문제가 있는가” 에 대한 상태다.

따라서:

허위/잘못된 인증 확인 → 회원 verification 인증 취소됨 / revoked (신청자 취소와 구분)

욕설, 스팸, 반복적인 운영규칙 위반 → activity/account restriction

으로 분리한다.

행동 문제가 있다는 이유만으로 학생 인증을 취소하지 않는다.

### 관리자 moderation 조치

첫 MVP의 개념적인 결과는 다음 정도로 유지한다.

- 문제 없음
- 안내/경고
- 콘텐츠 숨김
- 필요한 범위의 제거
- 활동 제한
- 계정 제한

지나치게 세분화된 제재 matrix나 7일/30일/영구 등 정확한 기간표는 이번 Product Spec에서 고정하지 않는다.

### 자동 제재 금지

다음 숫자만으로 자동 moderation하지 않는다.

- 신고 수
- D-09 부정확 평가 수
- D-11 도움되지 않았어요 수

최종 moderation action은 별도 검토를 전제로 한다.

### 사용자 콘텐츠 직접 편집

관리자는 일반적으로 사용자 질문/답변 본문을 대신 수정하지 않는다.

정보가 오래되거나 잘못된 경우:

- D-09
- 작성자 수정
- 새 답변
- 필요한 moderation

등 기존 메커니즘을 사용한다.

예외: 개인정보, 법적 문제, 보안 문제 등으로 콘텐츠 일부를 그대로 유지하면 안 되는 경우에는 필요한 최소 범위의 마스킹/제거가 가능하다.

이러한 예외적 관리자 변경에도 관리자 조치 기록을 남긴다.

### tombstone / hard delete

일반 moderation에서 콘텐츠를 숨길 때는 가능하면 tombstone을 유지한다.

예: `관리자에 의해 숨겨진 답변입니다.`

이를 통해 Q&A의 대화 맥락과 존재 기록을 유지한다.

hard delete 또는 본문 자체 제거는:

- 개인정보
- 법적 문제
- 보안 문제

등 콘텐츠 자체를 안전하게 남길 수 없는 경우에만 필요한 범위에서 사용한다.

### audit trail

중요한 관리자 action은 audit trail을 남긴다.

최소 개념:

- 어떤 관리자/권한 주체가
- 언제
- 어떤 대상에
- 어떤 조치를
- 어떤 이유로

수행했는지 추적 가능해야 한다.

대상 예:

- 인증 승인
- 인증 거절
- 인증 취소
- 콘텐츠 숨김
- 콘텐츠 제거
- 회원 활동 제한
- 계정 제한
- 출처 요청 승인/반려
- 출처 일시 중단/지원 종료
- D-09 관리자 확인
- 관리자 capability 부여/회수

정확한 schema는 후속 기술 설계에서 정한다.

### 사용자에게 관리자 조치 안내

모든 내부 관리자 정보나 internal note를 공개할 필요는 없다.

하지만 사용자의 계정/활동에 직접 적용된 중요한 제한에는 사용자가 이해할 수 있는 최소한의 사유를 제공한다.

예: Q&A 작성 기능이 제한되었습니다. 사유: 반복적인 스팸 게시.

Issue #25 PG-6에 따라 활성 콘텐츠 작성자는 본인 조치의 종류·시각·안전한 공개 사유를 확인한다. 신고자 신원·원문 주장·내부 메모는 공개하지 않고 관리자 내부 사유와 작성자 공개 사유를 구분한다. 신고자는 자기 접수 여부와 개략적 처리 상태만 확인하며 일반 공개 화면에는 개인정보 없는 최소 Tombstone을 제공한다. 숨김·복구·재검토 종결의 작성자 공개 사유는 제한된 길이의 비어 있지 않은 안전한 설명이어야 한다.

### 복구 가능성

가능한 관리 조치는 원칙적으로 복구 또는 해제가 가능하도록 한다.

예:

- 콘텐츠 숨김 → 복구
- 활동 제한 → 해제
- 출처 일시 중단 → 활성
- D-09 변경 확인됨 → 확인 해제

다만 D-05 보관기간 정책에 따라 이미 영구 삭제된 raw verification proof 등 본질적으로 복구 불가능한 데이터는 복원할 수 없다.

### 재검토/이의제기

첫 MVP에서 별도의 정교한 appeal-ticket 시스템을 필수로 구현하지 않는다.

그러나: 관리자 조치가 잘못되었다고 생각하는 사용자가 운영상 재검토를 요청할 수 있는 경로는 제공한다.

Issue #25 PG-5는 앱 내 비공개 작성자 조치/상태 목록과 조치별 재검토 접수 경로를 승인한다. Tombstone에서 이 목록을 찾을 수 있게 하며 SQL에서 숨김 공개 DTO와 별개로 소유관계를 확인한다. 활성 작성자는 학생 인증 취소·미인증·활동 제한 상태에도 본인 조치에 대한 재검토를 요청할 수 있고 탈퇴 계정의 로그인은 허용하지 않는다. 조치/작성자별 하나의 요청과 동일 요청 재전송은 같은 접수 결과를 사용하되 이후의 별도 조치에는 최초 요청 기회를 보장한다. 신규 신고의 quota로 이 최초 재검토를 막지 않는다. 새로운 신고와 구분하여 비공개 Q&A queue에서 접수/검토/종결하고 안전한 작성자 사유를 제공하며, 복구는 별도의 audit 조치로 남긴다.

### 공지 출처 관리

출처 관리 capability는 다음과 같은 운영 작업을 할 수 있다.

- 신규 출처 요청 검토
- 지원 예정 결정
- 실제 출처 등록
- 출처 metadata 정제
- 출처 일시 중단
- 재활성화
- 지원 종료
- 신규 회원 기본 구독 출처 세트 관리

D-12 원칙 유지: 관리자가 신규 회원 기본 구독 세트를 변경해도 기존 사용자의 현재 subscription은 자동 변경하지 않는다.

### D-09 관리자 확인

충분한 근거가 있는 경우 관리 capability를 가진 운영자는: `변경 확인됨` 등의 별도 상태를 부여할 수 있다.

하지만:

- 모든 D-09 제보를 관리자가 확인할 의무는 없음
- 관리자 확인이 없어도 D-09 작동
- 필요성이 있을 때만 선택적으로 사용

### 관리자의 일반 Q&A 활동

관리자가 일반 사용자로 Q&A에 참여할 경우 그 사람이 관리자라는 이유만으로 해당 답변을 특별취급하지 않는다.

예:

- 자동 공식자료 기반 X
- 자동 채택 X
- D-09 가중치 X
- D-11 가중치 X

일반 사용자와 동일한 Q&A 평가 규칙을 적용한다.

### 자기 관련 moderation

운영상 가능하다면: 관리자 자신의 콘텐츠 또는 자신에 대한 신고/제재 건은 다른 관리자가 처리하는 것을 원칙으로 한다.

작은 초기 서비스에서 이를 완전한 기술적 강제사항으로 만들 필요는 없지만, 이해충돌을 줄이기 위한 운영 원칙으로 둔다.

관련 action은 audit trail을 남긴다.

### 관리자 capability 관리

관리 capability 자체를 부여하거나 회수할 수 있는 별도의 상위 권한이 필요하다.

권한이 회수된 경우:

- 이후 해당 관리 기능 접근 차단
- 과거 관리자 action/audit 기록은 삭제하지 않고 유지

### 보관기간

정확한:

- 관리자 제재 기간
- audit-log 보관기간

을 이번 Product Spec에서 임의로 30일/1년/3년 등으로 고정하지 않는다.

후속:

- 운영정책
- 개인정보정책
- 보안정책

확정 시 별도로 결정한다.

## D-01~D-07 추가 일관성 조건

### D-02 vs D-04

email verification과 member/student verification은 별개다.

email ownership verified ≠ AICHIVE verified member

### D-04 vs D-05

verification 신청이 30일 미처리된 경우:

회원의 현재 verification: 신청 전·application 심사 중·30일 미처리 만료 후 모두 미인증 유지/복귀.

application: 심사 중 → 30일 미처리 → 만료됨.

raw proof: D-05에 따라 mandatory 삭제. 사용자는 새 증빙으로 재신청 가능.

application 만료는 관리자 심사 후 거절, 신청자 취소, 기존 회원 verification revoke 및 정기적인 인증 만료와 구분한다. pending 신청을 사용자가 취소하면 application은 신청자 취소됨, 회원은 미인증 유지/복귀이며 원본은 가능한 한 신속하게 삭제한다.

### D-03 vs D-07

탈퇴 후 공개 attribution에 nickname이 남으면: nickname reserved 유지.

공개 attribution 자체가 전혀 남지 않는 탈퇴 계정이라면: nickname 영구 reservation 불필요.

### D-04 vs D-06

verification 완료: → Verified Member community 권한 가능

verification 미완료: → Member 권한

verification revoke: 회원의 현재 verification은 인증됨 → 인증 취소됨 / revoked. 권한은 일반적으로 미인증 회원 수준으로 복귀한다. 이는 application 신청자 취소와 다르다.

운영 behavior 문제: → verification revoke가 아니라 restriction

### D-05 vs D-17

raw verification proof: → Verification Reviewer만 접근

blanket admin access 금지.

### D-06 vs D-07

공개 Q&A read/search: → Guest 가능

질문/답변 작성: → Verified Member

미인증 Member: → 공지 personalization은 가능하지만 Q&A write는 불가.

### D-07 vs D-08

일반 arbitrary file attachment가 첫 MVP 필수가 아니어도 D-08 공식자료 근거자료 attachment는 허용되는 명시적 예외다.

### D-07 vs D-09

stale / changed / inaccurate information: → D-09

abuse / spam / privacy / policy problem: → D-07 report

### D-07 vs D-10

질문자 채택: → 질문 close 아님 → 새 답변 계속 가능

### D-07 vs withdrawal

withdrawal:

- authored public Q&A 유지
- attribution 유지
- `탈퇴됨` 표시
- login/edit 불가
- private email/proof는 공개하지 않음

## 결정 간 일관성과 후속 구현 gate

D-08 vs D-09:

- D-08 = 답변이 무엇을 근거로 작성되었는가
- D-09 = 답변에 포함된 정보가 현재도 유효/정확한가

D-09 vs D-11:

- D-09 = 현재성/정확성
- D-11 = 답변 전체의 도움 여부
- 서로 자동 연동하지 않음

D-10 vs D-09:

- 질문자 채택이 현재성/정확성을 보증하지 않음
- D-09 결과가 나빠져도 자동 채택 취소하지 않음

D-10 vs D-11:

- 질문자 채택과 커뮤니티 도움 평가는 독립
- 도움돼요 최다 답변을 자동 채택하지 않음

D-07 vs D-09:

- 정보가 오래됨/부정확함 = D-09
- 운영규칙 위반/스팸/개인정보/괴롭힘 = D-07 신고

D-07 vs D-08:

- 일반적인 Q&A 파일 첨부는 첫 MVP 필수 기능이 아니어도

  D-08 공식자료 근거 첨부는 허용된 별도 예외

D-09/D-11 vs revision:

- 실제 저장 내용이 바뀌는 답변 수정 시 기존 평가는 이전 revision에 보존
- 새로운 현재 revision은 새 평가 집계
- 오타·표현 수정도 새 revision에서 평가 시작; 정규화 후 동일한 재저장만 기존 revision·평가 유지
- 현재 revision에만 신규 평가 허용, 과거 revision 내용·근거·평가 집계는 공개 열람

공개된 현재·과거 revision 열람에는 Issue #25 PG-4의 완전한 숨김 정책이 우선한다. 숨김은 저장된 내용·근거·평가·채택·이력을 삭제하거나 새 revision을 만드는 동작이 아니며 모든 일반 공개 경로를 차단한다.

D-10 vs revision:

- 수정 이후에도 채택 유지
- 채택 당시 revision은 보존
- 채택 이후 변경 사실 표시

D-12 vs D-13:

- D-12 = 이미 지원되는 출처의 구독/탐색
- D-13 = 아직 지원되지 않는 출처의 추가 요청

D-12 vs admin:

- 관리자가 신규 회원 기본 구독 세트를 변경 가능
- 기존 사용자 subscription 자동 변경 금지

D-13 vs security:

- 사용자 입력 URL은 참고 데이터
- 자동 fetch/scraping 시작 금지
- 관리자 검토 후 실제 지원 출처 확정

D-17 vs D-05:

- raw verification proof는 Verification Reviewer만 접근
- blanket admin access 금지

D-17 vs D-04/D-06:

- 인증 revoke와 운영 restriction은 서로 다른 개념

D-14~D-16:

- 첫 MVP 밖으로 명시적으로 DEFERRED
- UNDECIDED로 남기지 않음
- future implementation 전에 human product decision 필요

D-01~D-13 및 D-17의 승인과 D-14~D-16의 명시적 유예를 기록했다. 이 기록 단계에서는 Auth/RLS/Q&A/admin/DB schema/migration/인프라를 구현하지 않는다. 후속 기능 작업에는 별도 Task Contract와 구현 승인이 필요하고, 유예된 시간표/course/snapshot에는 별도 인간 제품 정책 결정이 선행되어야 한다.

후속 정책·설계에 남긴 사항은 임의의 기본값으로 채우지 않는다. 실제 저장 변경마다 새 revision에서 평가를 시작하는 정책은 2026-10-10 사람이 승인하여 의미 판별 gate를 해소했다. 정확한 제재 기간과 audit-log 보관기간, D-09 개별 평가자의 관리자 접근 범위와 평가 악용 무효화의 상세 정책은 제공된 승인 범위를 넘어 확정하지 않는다. D-05의 인증자료 보존·삭제 기한은 그대로 적용한다.

새로운 제품 정책·수집 정보·보존 확대는 사람 승인이 필요하다. 기술 선택과 경계는 후속 승인 task, [architecture](../architecture/OVERVIEW.md), [database rules](../database/RULES.md), [security rules](../security/RULES.md)를 따른다. Issue #3의 Product Spec 기록·검토 workflow는 PR #4 merge와 Issue 완료로 종료되었다. 후속 기능 작업에는 별도 Issue/Task Contract와 구현 승인이 필요하며, D-14~D-16의 future implementation에는 별도 human product decision이 선행되어야 한다. 정책 승인과 Issue 완료는 release/deployment 또는 기능 구현 완료를 뜻하지 않는다.
