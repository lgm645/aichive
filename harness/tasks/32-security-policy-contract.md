# Task #32: 공동 관리자 정책 기록 및 구현 계약

**POLICY_BASELINE_APPROVED_IMPLEMENTATION_BLOCKED_PENDING_DESIGN_REVIEW** · 2026-10-18 KST

이 Task는 승인된 정책을 구현 수용 기준으로 고정한다. **현재 실행 범위는 문서뿐**이며 아래 S 기준/구현 후보는 코드 작성 허가가 아니다. 독립 설계 리뷰 이후에도 사용자의 별도 코드 구현 승인이 필요하다.

## Contract

- Issue: https://github.com/lgm645/aichive/issues/32
- Parent: https://github.com/lgm645/aichive/issues/29
- Epic: https://github.com/lgm645/aichive/issues/27
- Product requirement/decision: [ADR 0003](../../docs/decisions/0003-contest-admin-security-policy.md); [SPEC](../../docs/product/SPEC.md) D-02/D-05/D-06/D-17; 사용자 2026-10-18 승인 P1–P6/P8, 이미 선택된 경로 B 및 P7 유예.
- Outcome: 정확한 두 개인 계정의 최종 2×5 capability, Bootstrap/Hold/MFA/탈퇴/Recovery/감사 요구를 독립 설계 리뷰 가능한 계약으로 기록하고 #29/#32 및 문서 전용 Draft PR 하나로 추적한다. 미래 구현은 S-01–S-14 실제 관측 후에만 수용한다.
- Base commit: 66d7684e0efa88d60423f2a5f1a2181e0f968690
- Dependencies: 병합 PR #33의 네 문서, CLOSED Stage A #28의 Task/Evidence/ExecPlan 및 001–044, [Architecture](../../docs/architecture/OVERVIEW.md), [DB Rules](../../docs/database/RULES.md), [Security Rules](../../docs/security/RULES.md). 과거 리뷰 PASS는 이번 설계/구현 PASS가 아니다.
- Allowed modification areas: 이번 문서 실행은 아래 D1–D8만. GitHub는 #32 본문에 최신 정책 상태를 추가하면서 원문 보존, #29 추적 댓글, 같은 브랜치의 Draft PR 하나 및 그 증거 갱신만. 미래 코드 후보 E1–E9는 ExecPlan에 있으며 전부 구현 Gate 대기다.
- Forbidden modification areas: 모든 앱/서버/테스트 코드, SQL/Migration/기존 hash inventory, dependencies/package-lock/runtime/workflows, SPEC/PROJECT_STATE 및 다른 canonical 문서, 기존 Stage A 문서/리뷰 원본/실패 이력. 실제 사용자 조회·등록·grant, 합성 Bootstrap, 운영 credential 발급/회전, Supabase DB/Storage 쓰기, Production/notice_all 접근, 기존 branch/evidence 삭제, Ready/merge 및 #29/#32 종료 금지.
- Non-goals: B-1 범용 위임·회수, 조직/학생회/학과사무실 임명·자동 승계, master_admin·ID 예외, D-09 관리자 평가 기능, 보존기간 숫자 확정, 실제 운영 신뢰 기반 검증 완료 선언, 새 독립 리뷰 PASS 발급.
- Acceptance criteria:
  - AC-1: 원격 main/Issue/PR/작업 트리를 확인하고 예상 기준 일치, Stage A CLOSED, 기존 branch 보존, 중복 PR 없음과 문서 전용 범위를 기록한다.
  - AC-2: ADR에 승인 P1–P6/P8과 P7 유예를 정확히 반영한다. 최종 10개 연결과 신규 grant 수를 구분하고 정책·설계·구현·운영 승인을 분리한다.
  - AC-3: S-01–S-14 모두 독립적인 수용 조건/검증 연결을 가지며 F-01–F-05에 불변식·경계·거부·환경·리뷰 증거·운영 Gate가 연결된다.
  - AC-4: ExecPlan의 12단계마다 실제 파일/함수/RPC/테이블, 예상 변경, 관측 결과와 중단 조건을 식별한다. 불확실한 파일/아키텍처는 SCOPE_REVIEW_REQUIRED로 남긴다.
  - AC-5: 실제 격리 Supabase/PostgreSQL/Auth/Storage/HTTP/390·320px, Stage A 전체 회귀와 오래된 JWT/URL/backup/race 검증을 명시한다. mock/PGlite/CI를 실제 provider PASS로 쓰지 않는다.
  - AC-6: 기존 승인/리뷰/FAIL을 보존하고 #32의 blanket 정책 미승인 상태를 새 상태로 갱신한다. #29 추적과 Docs-only Draft PR 하나의 본문/read-back이 일치한다.
  - AC-7: pinned npm ci, Harness, 전체 main...HEAD diff/보호 파일 검사, 원격 SHA 확인과 최종 HEAD CI가 관측되어 있다. 설계·코드/행동 독립 리뷰는 별도 대기 상태로 정확히 기록한다.
  - AC-8: 최종 문서 경로·SHA·PR·F별 Gate를 Reviewer에게 전달하고 ISSUE32_POLICY_CONTRACT_READY_FOR_INDEPENDENT_REVIEW 또는 ISSUE32_POLICY_CONTRACT_BLOCKED로 보고 후 STOP한다. 구현·Migration·계정·Production 변경이 없어야 한다.
- Required verification: 현재 V0는 .node-version(Node24.11.1)/npm11.6.2, npm ci --no-audit --no-fund, npm run check:harness, git diff --check 및 보호된 Git blob/hash 확인. DB_DRIVER=pglite, PGLITE_DATA=memory://, DATABASE_URL unset, NEXT_TELEMETRY_DISABLED=1. PR 최종 HEAD의 기존 Harness quality CI(설치/Harness/typecheck/test/build)를 확인한다. 실제 보안 검증은 S 표/ExecPlan의 미래 별도 승인 범위다.
- Approval boundaries: P1–P6/P8 기본 정책은 승인. 독립 설계 리뷰, E1–E9의 정확한 범위/추가 ADR 및 사용자 코드 구현 승인 전 모든 구현 차단. 기술 불가능/불명확 시 정책을 낮추지 말고 차이·대안을 보고. 실제 사람/P8 기간·폐기/Recovery 자격·담당자/Production 실행은 별도 Gate.
- ExecPlan: ../../docs/exec-plans/32-security-policy-contract.md
- Evidence: ../evidence/32-security-policy-contract.md

## 문서 allowlist

| ID | 이번 변경 가능 파일 | 제한 |
| --- | --- | --- |
| D1 | `docs/decisions/0003-contest-admin-security-policy.md` | 승인 정책, 근거, 운영 미결 사항 |
| D2 | `harness/tasks/32-security-policy-contract.md` | 이 계약과 checkpoint |
| D3 | `docs/exec-plans/32-security-policy-contract.md` | 세부 설계/실행·검증 계획 |
| D4 | `harness/evidence/32-security-policy-contract.md` | 실제 문서 관측 및 NOT_RUN/BLOCKED |
| D5 | `docs/exec-plans/29-contest-admin-scope.md` | 새 기준 링크/역사적 범위 안내만 추가 |
| D6 | `docs/exec-plans/29-contest-admin-issue-drafts.md` | 동일; B/C 내용 불변 |
| D7 | `harness/tasks/29-contest-admin-scope.md` | 동일; 당시 계약/checkpoint 보존 |
| D8 | `harness/evidence/29-contest-admin-scope.md` | 기존 전체 내용 보존, 새 승인 연결 append만 |

## 미래 구현 경계

정책 적용 대상은 Bootstrap, 보안 Hold, 작업별 확인/현재 세대, 제한된 Recovery와 기존 네 관리자 기능의 경계 보강이다. 허용된 것으로 취급할 코드 파일은 **현재 0개**다. [E1–E9](../../docs/exec-plans/32-security-policy-contract.md#범위-후보와-승인-게이트)의 알려진 파일은 검토 후보이며, 불확실한 새 Auth/Storage/외부 원장·인프라 범위는 `SCOPE_REVIEW_REQUIRED`다. 승인 시 이 표의 정확한 파일/새 인터페이스와 조건을 갱신한 후 별도 `feat/32-…` 브랜치를 만든다. 지금의 문서 브랜치에서 구현하지 않는다.

기존 Migration **001–044 및 기존 44개 hash entry는 불변**이다. 후속 구현 직전 fetch/열린 PR/다른 writer/실제 적용 ledger를 재검사하여 그때의 다음 forward 번호를 선택한다. 현재 다음 후보는 045이나 번호·파일을 예약하거나 생성하지 않는다. 이미 적용된 Migration 수정, 기존 hash 교체, real-account seed, generic SQL grant는 금지한다. 신규 hash는 승인된 새 Migration에만 추가한다. raw SQL 반복 실행과 ledger-aware skip을 구별하고 전진 복구·실패 rollback·populated restore를 검증한다.

## S-01–S-14 — 미래 구현의 전체 수용 기준

아래는 모두 현재 **NOT_RUN**이다. 문서 AC의 PASS와 보안 S 기준 PASS는 구분한다. 테스트 ID는 ExecPlan의 V 표를 참조한다.

| ID | 반드시 관측할 결과 | 연결 |
| --- | --- | --- |
| S-01 | 서로 다른 두 사람의 계정 소유·Auth ID/account ID·각 MFA를 확인하는 프로토콜. 합성에서는 두 독립 fixture로만 입증. 동일인/동일 계정/교환 UUID/세 번째 대상/임의 capability/타 환경·만료 확인 거부. | P1–P3; V1,V2 |
| S-02 | 두 계정 각각 정확한 다섯 연결. 적법 기존 연결 수와 신규 수 합계 10. 신규 연결·각 연결 감사(신규/기존 구분)·batch receipt·완료 표지·확인 소비가 모두 commit 또는 이번 변경 0으로 rollback. 기존 연결은 실패에도 보존. 동시 Bootstrap 한 건만 commit. | P2; V1,V3 |
| S-03 | 동일 요청은 결과 조회만; 같은 ID의 payload 교체·새 ID 재Bootstrap·완료 뒤 grant 삭제 후 재실행 거부. 응답 유실/프로세스 재시작/외부 receipt 불일치/백업 세대 rollback에서도 과거 확인/nonce 부활 금지. | P2/P8; V3,V9 |
| S-04 | ordinary UI/API/direct RPC/옛 overload/범용 service 경로에서 self-grant, 자기/상대 root grant/revoke 및 보호된 창립자의 업무 권한 간접 제거 거부. B-1 임명/위임 경로 없음. | P1/P7; V4 |
| S-05 | caller의 actor/operator/MFA/epoch 주장은 신뢰하지 않음. capability_manager 단독으로 네 업무 또는 proof 접근 불가. 각 기능의 개별 권한·목적·대상 제한과 least privilege 유지. | P1/P3; V4,V5 |
| S-06 | 한 명/두 명/마지막 관리자의 deny-only Hold 뒤 오래된/새 세션의 보호 읽기·쓰기·queue·proof/image·앱 root 접근 거부. Stage A restriction도 계속 거부. 다섯 grant 행 보존; 별도 운영 자격의 emergency deny/Recovery는 독립 정책을 따른다. | P3/P4; V5,V6 |
| S-07 | 완료된 Hold 이후 과거 Signed URL·direct Storage·fresh-origin·CDN·range/conditional 새 원본 접근 실패. 준비 중/전송 중 응답을 정확히 구분. 미검증 topology는 NOT_RUN/BLOCKED, 실패는 FAIL. 기존 Q&A Vault/Policy B와 D-05 보존. | P4; F-01; V6 |
| S-08 | grant revoke/regrant, restriction release, Hold release, recovery 전 saved form/JWT/보안 세대 거부; 새 세대에서 새 확인/폼은 성공. 실제 다중 PostgreSQL 연결의 양순서 race·lock wait·deadlock·timeout에서 부분 grant/성공 감사 없음. | P2–P6; V2,V7 |
| S-09 | 정상 실수의 마지막 root 제거 거부, 한 명 탈퇴 뒤 적격 한 명 임시 운영, 탈퇴자 정족수 제외/자동 이전 금지. 마지막/동시 탈퇴와 emergency Hold는 0명 RECOVERY_NEEDED 허용. 직접 RPC·cleanup과 일반 회원 탈퇴/구제권 보존. | P5; V7,V10 |
| S-10 | A/B/C 복구: 한 명/양측 앱·MFA 상실, 기존 operator까지 상실한 뒤 별도 합성 신뢰 기반의 신규 자격 발급/승인/복구. 옛 operator/request/token 거부; 신뢰 근거·정족수 부재 STOP. withdrawn/restricted 부활·Bootstrap 재실행 없음. 실제 자격 가용성 증명과 구별. | P1/P6; F-02; V8,V9 |
| S-11 | 여섯 목적별 기록과 최소 actor/target/action/time/version/operation/승인 provenance, 사유 분리. 무권한 조회/update/delete/truncate 거부, 실패를 성공 audit로 남기지 않음. 합성 unlink/폐기/backup 복원 차단과 최소 anti-replay 상태 유지. 비밀/원본 증빙 없음. | P8; V9,V11 |
| S-12 | 실제 RLS·GRANT·SECURITY DEFINER/search_path·volatility·모든 overload·역할 상속/SET ROLE/직접 DML·default privileges 확인. app/service에서 operator 취득·함수 실행·SQL injection·자유 대상 열거 거부. owner/superuser 탈취까지 DB 자체가 방어한다고 주장하지 않음. | P1/P2; V4 |
| S-13 | 001–044 bytes/hash와 Stage A 제재/appeal/044 ABA, 사용자 본인 권리, Auth/Verification/Notices/Q&A/revision/D09–D11/Vault/Policy B 보존. 새 forward/failure/retry/restore 및 개인정보 폐기 후 복원 회귀. | P3–P8; V10,V11 |
| S-14 | exact code와 최종 HEAD CI, 실제 provider/HTTP/390·320 브라우저 증거, 새 독립 코드/행동 리뷰. self-test/과거 #33 리뷰를 새 독립 PASS로 쓰지 않음. 구현 검증·merge·시연·실계정·release/Production Gate 구분. | V12; 전체 F/Gate |

## 독립 리뷰와 중단 조건

설계 Reviewer에게 repository, #27/#29/#32, PR #33 리뷰 receipt, 이 계약/ADR/ExecPlan/Evidence, 기준 SHA와 최종 원격 HEAD, 전체 `origin/main...HEAD` diff를 전달한다. P별 승인 충실도, S 전 항목과 F 전 항목, threat/actor matrix, Provider 검증 전략, exact scope 및 미승인 운영 Gate를 검토한다. 결과는 새 SHA에 귀속하며 설계 PASS가 있어도 구현 승인으로 바꾸지 않는다. 구현 후에는 다른 단계의 새 독립 코드/행동 리뷰가 필요하다.

예상 밖 main/브랜치/작업 트리·겹치는 writer, 기존 Migration/hash 변조, 실제 데이터/Production 필요, 권한·PII·아키텍처 범위 확대, 5분 확인/현재 세대의 강제 불가, 기존 URL 폐쇄 불가, 복구 신뢰/정족수 부재, 안전하지 않은 잠금/부분 성공, 실제 보안 검증 실패 시 영향받는 경계를 STOP한다. 새 정책을 임의 발명하거나 기간 완화/TTL 대기/단독 복구로 우회하지 않는다. 실패한 독립 리뷰는 새 수정과 재리뷰 전까지 유지한다.

## Checkpoint

- State: ready-for-review
- Branch: chore/32-security-policy-contract
- Last remote checkpoint SHA: 64cd5ab693da6caac04406018ea7565998bc7b4e (push/원격/PR34 HEAD 일치와 clean 확인; 이후 추적 메타데이터 commit의 최신 SHA는 PR/Issue checkpoint가 소유)
- Last verified commit SHA: 64cd5ab693da6caac04406018ea7565998bc7b4e (같은 committed HEAD의 Harness16계약/52fixtures 및 전체 main...HEAD diff PASS; CI는 아래 별도 확인)
- Last completed milestone: ADR/Task/12단계 ExecPlan/Evidence와 기존29 이력 연결 8개 Markdown 작성·push. [Docs-only Draft PR34](https://github.com/lgm645/aichive/pull/34) 생성/본문·8파일 read-back 확인. #32 본문에 새 정책 상태 추가·원문 전체 보존, [부모29 추적 댓글](https://github.com/lgm645/aichive/issues/29#issuecomment-6240894724) 확인. #29/#32 OPEN, 기존 branch 보존.
- Next exact action: 이 추적 메타데이터의 V0/push/원격 및 최종 HEAD CI를 확인해 PR34와 #32 checkpoint에 결과 SHA/링크를 남기고 보고 후 STOP한다. 후속 독립 Reviewer는 최신 PR HEAD와 ADR/Task/ExecPlan/Evidence 및 #27/#29/#32를 검토한다. 리뷰 후에도 별도 사용자 구현 승인 전에는 코드 작업을 시작하지 않는다.
- Blockers: 문서/추적 작성 차단 없음; 최종 CI는 완료 확인 대기. 코드 구현은 독립 설계 리뷰 및 별도 사용자 승인 대기. F01–F05 High/OPEN, provider feasibility/추가 scope 및 실운영 P8·실제 Recovery 자격·Production Gate 미완료.
- Checks still required: 추적 메타데이터 V0/원격 확인 및 최종 PR HEAD CI. 최초 checkpoint CI39068557807은 당시 in_progress이며 PASS로 기록하지 않는다. 최종 결과는 PR34/Issue32 checkpoint에 추가한다. 새 독립 설계 리뷰와 모든 S 보안 runtime 검증 NOT_RUN.

## Implementation discoveries

- 2026-10-18: `origin/main`은 예상 66d7684e…와 일치. 기존 `chore/29-contest-admin-scope`는 f0e93f60…에 보존. PR33은 병합되었으나 main의 계획 문서는 당시 미승인 기록을 유지한다. 이번 ADR이 정책 변경분의 근거다.
- 2026-10-18: `verification-storage.ts`의 signer와 proof route는 Signed URL redirect다. `evidence-vault.ts`는 getUser의 ID를 service-only RPC에 전달하며 MFA 증거는 전달하지 않는다. 기능 gate 한 개 수정으로 전체 집행을 주장할 수 없다.
- 2026-10-18: 041 read는 account→restriction→capability, 044 mutation은 ordered accounts→capability→restriction, 042 trigger는 capability→restriction, evidence revalidation은 permit→account다. 이는 정적 잠금 그래프 관측이며 새로운 deadlock 재현이 아니다.
- 2026-10-18: 004 withdrawal은 last-manager 검사 없이 withdrawn/cleanup job을 확정한다. 정책 P5는 마지막 관리자의 탈퇴권을 보존하므로 일반 제거 거부와 자발적 탈퇴/긴급 Hold를 구분해야 한다.
- 2026-10-18: 현재 코드/Migration에서 새 관리자 MFA/Hold/governance 집행은 확인되지 않았다. 공식 provider 문서의 TOTP/AAL 지원 설명은 이 앱의 5분 작업 binding·즉시 factor 변경 무효화 증명이 아니다.
