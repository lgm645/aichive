# AICHIVE 배포 준비 및 운영 연결 가이드

> 상태: **배포 준비 안내**. 이 문서의 존재 또는 CI 성공은 실제 배포·Hosted Auth 검증·11개 출처 수집 완료를 뜻하지 않는다.
> 승인 경계: [개발 절차](docs/development/WORKFLOW.md)와 [보안 규칙](docs/security/RULES.md). 배포, Supabase 설정 변경, Secret 등록, 외부 게시판 요청은 각각 운영 승인 및 실제 대상 검증 후 진행한다.
> 기존 `notice_all` 인프라/자격증명은 재사용하거나 변경하지 않는다.

## 시스템 구성과 권한 분리

- **웹**: Vercel의 Next.js 서버 → Supabase Auth, 허가된 `public` RPC(공지/Q&A). 서버 측 공개 RSS `/feed.xml`도 `list_public_notice_feed` RPC를 사용한다. 웹에서 직접 Postgres로 접속하지 않는다.
- **수집**: 별도의 수동 GitHub Actions 워크플로와 전용 최소 권한 DB 역할. GitHub Secrets에만 수집 연결 자격증명을 둔다. 현재 출처별 허용 정책 및 연결 오류 확인이 선행되어야 하며 자동 수집은 비활성 상태를 유지한다.
- **목표**: 기존 **11개 출처** 통합. 출처별 robots/이용조건 허용, 접근 권한 및 실제 저장 검증 없이 전체 수집 성공으로 표시하지 않는다.
- **관리자 권한**: Issue #32 / PR #35에서 유예 중인 설계와 별개. 승인되지 않은 관리자 기능을 배포 준비 과정에서 활성화하지 않는다.

## 1. 배포 이전 필수 확인

1. `main`에 반영된 코드를 기준으로 CI Harness·타입검사·전체 테스트·빌드 성공을 확인한다. 작업 중 Draft PR의 코드는 실제 배포 대상이 아니다.
2. Supabase `aichive-demo` 프로젝트(`hxxlyxcgkioadpqzdgnj`)가 **올바른 환경인지** 확인한다. 운영 DB에 `npm run db:init`, `db/schema.sql`, 오래된 스키마 초기화를 실행하지 않는다. AICHIVE의 버전별 Migration/RLS는 별도 검토·승인된 절차로만 적용한다.
3. `public` Data API 노출, 필요한 공지/Q&A RPC `EXECUTE` 권한, RLS와 `anon`/authenticated 경계를 확인한다. `auth_private`·`notice_private`·`qna_private` 등을 Data API에 노출하지 않는다.
4. 로그인/이메일 확인/비밀번호 복구 설정 및 Confirm email의 **현재 상태**를 대시보드에서 직접 확인한다. 이 항목은 과거 기록상 `NOT_VERIFIED`이며, Secure email change 활성화만으로 유추하면 안 된다.
5. `/api/refresh` 비인증 차단(PR #51 대상)이 `main`에 병합됐는지 확인한다. Draft 상태라면 공개 배포 차단 조건이다.

## 2. Vercel 프로젝트 연결 (배포 승인 이후)

1. <https://vercel.com>에서 AICHIVE의 **별도** GitHub 저장소 `lgm645/aichive`를 Next.js 프로젝트로 연결한다.
2. 실제 사용할 HTTPS 주소를 정한다. 이 주소의 **origin**(예: `https://aichive.example`; 경로/쿼리/끝 슬래시 없음)을 `APP_ORIGIN`으로 사용한다. 임의의 Preview URL과 본 서비스 URL을 혼동하지 않는다.
3. Vercel의 환경변수를 아래 웹 런타임용으로만 설정한다.

| 웹 환경 변수 | 설정 방법 |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Dashboard의 올바른 AICHIVE 프로젝트 URL (`https://hxxlyxcgkioadpqzdgnj.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | 같은 프로젝트의 **publishable key**를 대시보드에서 확인해 등록. 값 자체는 GitHub/문서/채팅에 게시하지 않음 |
| `APP_ORIGIN` | 위에서 확정한 실제 웹 URL의 HTTPS origin (예: `https://aichive.example`) |

**Vercel 웹 런타임에 두지 말 것:** `DATABASE_URL`, `DB_DRIVER=postgres`, `PG_POOL_MAX`, `SUPABASE_SECRET_KEY`, `service_role` 키, `AICHIVE_NOTICE_COLLECTOR_DATABASE_URL`, 수집 계정 비밀번호. 웹 서버가 공지를 읽기 위해 이런 권한을 요구하면 배포를 중단하고 코드 경계를 다시 점검한다.

Production/Preview/Development마다 `APP_ORIGIN`과 Auth redirect 허용 주소의 정확한 짝이 필요하다. Preview를 허용할 계획이 없다면 인증 시연은 고정된 Production 도메인에서만 진행한다. Vercel에 등록하는 변수는 서버 배포에서 적용되며 **값 자체를 CI 출력으로 검증하지 않는다**.

## 3. Supabase Auth URL 구성 (변경 전 승인 필수)

Dashboard의 **Authentication → URL Configuration**에서 다음을 확인한다.

- **Site URL**: 실제 Production `APP_ORIGIN`(기존 `http://localhost:3000`을 그대로 유지한 채 공개 배포하지 않음).
- **Redirect URLs**: 이메일 확인/복구용으로 앱이 사용하는 `https://<실제 호스트>/auth/confirm`을 허용한다. Recovery 흐름의 `?intent=recovery` 쿼리가 실제 allow-list 규칙과 일치하는지 확인한다.
- 로컬 테스트가 필요하면 `http://localhost:3000/auth/confirm`도 별도로 허용한다. 배포 미확정 단계에서 무제한 `**` 와일드카드를 추가하지 않는다.
- **Confirm email**, 이메일 발송 한도와 전달 가능성을 실제 Dashboard·테스트 결과로 확인한다. `Confirm email`의 기존 상태는 아직 확인되지 않았다.

공식 참고: <https://supabase.com/docs/guides/auth/redirect-urls>.

## 4. 공지 수집 연결은 웹 배포와 별도

- GitHub Actions에는 **전용** 제한된 수집 역할의 자격증명만 등록한다. `AICHIVE_NOTICE_COLLECTOR_DATABASE_URL`은 수집 워크플로에서만 사용한다.
- `DATABASE_URL`이라는 범용 Secret이나 Supabase 최고 권한 계정을 수집 대체 자격으로 넣지 않는다.
- 현재 DB 로그인 진단 실패가 있었으며 원인은 아직 확정되지 않았다. Codex의 수집 연결 진단과 출처별 정책 확인 후, 허가된 소규모 수집 → 데이터 보존 비교 → 11개 출처 순차 검증을 진행한다.
- 기존 자동 수집 비활성화를 유지하고 수동 실행도 승인된 정확한 워크플로와 출처로 제한한다. 학교 정책이 차단하거나 불명확한 출처는 우회하지 않는다.

## 5. 배포 후 점검 (실제 배포 승인 필요)

- 브라우저 비로그인/로그인 각각 홈, `/notices/all`, `/feed.xml`(RSS XML), 공지 상세 링크, 필터·검색이 정상인지 확인한다.
- 로그인·가입·이메일 확인·복구 URL의 호스트와 리다이렉트를 확인한다. 새 테스트 사용자 생성은 사전 승인 후에만 한다.
- 두 기존 테스트 계정으로 개인 구독 피드의 권한 분리를 검사하고, Q&A 작성·답변·채택은 데이터 변경을 포함한 별도 승인된 테스트로 검증한다.
- `/api/refresh`가 인증 없이 읽기/쓰기 요청에 대해 차단되는지 확인한다. 외부 공지 수집은 이 웹 API가 아닌 전용 Actions 경로로만 실행한다.
- Storage 인증 증빙, 관리자 보안 Issue #32 등 **유예된 고위험 기능은 완료로 표시하지 않는다**.
- 종료 후 환경값 노출 여부, DB 데이터·사용자·구독 보존, 로그와 권한의 최소화, 필요 시 credential 회수까지 확인한다.

## 제외할 오래된 절차

이 저장소의 과거 배포 가이드에 있던 `npm run db:init` / `db/schema.sql`의 Hosted 실행, Vercel에 원시 Postgres 자격증명 등록, 매시간 자동 수집이 이미 활성화되었다는 가정, 공개 수동 새로고침이 쓰기 가능하다는 설명은 **현재 AICHIVE 구현의 배포 절차가 아니다**.

**완료 조건:** 심사위원이 실제 HTTPS URL에서 필수 기능을 사용할 수 있고, 데이터 권한·Auth redirect·최소 수집·보존 검사와 발표 시연이 확인되었을 때만 서비스 배포 완료로 보고한다.
