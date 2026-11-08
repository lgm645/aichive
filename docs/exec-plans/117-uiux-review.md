# UI UX Pro Max 분석과 AICHIVE 적용 기록

[작업 계약](../../harness/tasks/117-uiux-promax.md) · [검증 근거](../../harness/evidence/117-uiux-promax.md)

## 분석 기준과 결론

2026-11-09 기준 공식 [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/tree/4f2dbb67e64969a9a30ab00742f2d55d66ddec2b)을 로컬 조사 사본으로 읽었다. 기준 SHA는 `4f2dbb67e64969a9a30ab00742f2d55d66ddec2b`다. AICHIVE 기준은 main `71594c9f559aed074af5fe94c40e0881073828ab`이며 이전 #115의 개선을 포함한다. 이번 사용자의 선택은 “명확한 글자, 목록, 동선을 중심으로 하되 불편한 부분 개선”이다. 이후 로그인·회원가입 화면 개선과 Whale 관리자 세션의 읽기 확인도 요청했다.

이 저장소의 핵심은 UI를 자동 수정하는 실행 엔진이 아니라, 로컬 디자인 자료 검색과 추천을 조합하는 스킬이다. 실제 코드의 문제 확인, 제품에 맞는 판단, 구현과 브라우저 검증이 별도로 필요하다. 원본 스킬 전체나 CLI를 AICHIVE 실행 의존성에 넣지 않고 검증한 지침을 기존 React/Next/CSS에 적용했다.

## 구조와 제공 기능

| 구성 | 확인한 역할 | AICHIVE 사용 판단 |
|---|---|---|
| `.claude/skills/ui-ux-pro-max/SKILL.md` | 우선순위, 검색 계약, 결과 재검토, 스택 탐지와 전달 전 확인 | 사용. 기능성 웹 UI에 맞는 항목만 적용 |
| `src/ui-ux-pro-max/scripts/search.py` | 도메인/스택 검색, JSON·전체 필드 출력, 디자인 시스템 생성 CLI | 외부 패키지 없는 Python 3 로컬 검색을 실행 |
| `core.py` | CSV 스냅샷·인덱스 캐시, BM25 점수, 쿼리 재작성/제안/기권, 정확한 정체성 및 현재/레거시 스택 분기 | 명시적 `--domain ux`, `--stack nextjs` 사용; 반환 항목을 직접 검토 |
| `design_system.py`, `reasoning_contract.py` | 제품·스타일·색·서체·구성 조합, 조건 규칙, 색 대비·다크 파생, source identities, variance/motion/density | 두 번의 탐색으로 한계 확인. 기존 디자인을 대체하거나 추천 원문을 저장하지 않음 |
| `data/*.csv`, `data/stacks/*.csv` | 검색 가능한 지침·디자인 자료와 스택별 적용 버전/확인일 | 현재 스냅샷에서 직접 확인. 실제 적합성이나 WCAG 인증을 보장하지 않음 |
| `--persist --output-dir … --page …` | MASTER와 페이지별 override 파일 생성; 기존 파일 보존, force로 덮어쓰기 | 기존 DESIGN.md가 권위이므로 별도의 충돌하는 MASTER 생성 안 함 |
| `templates/platforms/codex.json` | Codex 설치 위치 `.agents/skills/ui-ux-pro-max`; 데이터·스크립트와 SKILL 파일 생성 설정 | 향후 설치 경로 확인. 이번 실행에는 전역/프로젝트 설치가 필요하지 않음 |
| `cli/src/commands/init.ts`, `utils/template.ts` | 플랫폼별 설치·업데이트/제거, 번들 자료/릴리스 다운로드와 기존 레이아웃 처리 | 앱 기능이 아님. 설치기나 원격 생성기 실행 안 함 |
| `scripts/tests`, `validate_data.py` | 검색 적합성·자료 계약·IME·버전·동시 파일 생성 등의 upstream 회귀 자료 | 도구의 품질 관리 장치로 확인. AICHIVE 검증을 대신하지 않음 |

현재 `catalog-summary.json`의 값은 검색 가능한 스타일 80개(활성 51, 보조 29; 별도 deprecated 9), 제품/팔레트/추론 프로필 각각 192개, 서체 조합 74개, Google Fonts 1,934개, 선별 아이콘 105개, UX 지침 120개, 모션 프리셋 17개, 차트 유형 25개, 기술 스택 22개·스택 지침 1,278개다. 릴리스 설명의 예전 79/119 수치를 현재 데이터 수치로 사용하지 않았다.

검색 도메인은 style, product, color, typography, google-fonts, ux, icons, landing, chart, gsap, react, web이다. AICHIVE는 Next.js 16.4.3/React 19/CSS Modules를 사용한다. upstream Next 지침의 적용 표기는 16.2이므로 모든 세부 API를 16.4의 사실로 단정하지 않았다.

## 함께 들어 있는 스킬

| 스킬 | 제공 내용 | 이번 적용 |
|---|---|---|
| ui-ux-pro-max | UX·접근성·색·타입·레이아웃·스택 지침 검색 | 핵심으로 사용 |
| design-system | primitive→semantic→component 토큰, 컴포넌트 사양, 슬라이드 토큰 검증/생성 | 계층 개념만 기존 CSS 의미 변수와 비교. 토큰 생성기 실행 안 함 |
| brand | 브랜드 언어·정체성·일관성·에셋 관리 | 기존 PRODUCT.md/DESIGN.md를 기준으로 검토 |
| ui-styling | shadcn/Radix/Tailwind 컴포넌트·테마·반응형 | 현재 스택과 다르므로 도입하지 않음 |
| design | 로고·아이콘·CIP·배너·소셜 에셋 생성 | 현재 과업과 무관. 외부 생성 공급자나 키를 사용하지 않음 |
| banner-design | 매체별 배너 구성 | 앱의 목록·폼 개선과 무관 |
| slides | HTML 발표자료와 Chart.js | 앱 개선과 무관 |

원본 루트 LICENSE는 MIT이고 ui-styling에는 별도의 Apache-2.0 LICENSE.txt가 있다. 따라서 모든 하위 스킬·폰트·외부 에셋을 하나의 라이선스로 취급하지 않는다. 이번 변경은 upstream 구현·에셋의 복제 없이 지침을 검토해 AICHIVE 코드를 수정한다.

## 실행한 검색과 선별

재현 명령은 pinned 조사 사본의 `src/ui-ux-pro-max/scripts/search.py`를 Python으로 실행한다. 비공개 프로젝트 데이터나 계정 정보는 검색어에 포함하지 않았다.

| 검색 | 실제 결과 | 판단 |
|---|---|---|
| `"education community portal readable" --design-system -p AICHIVE --variance 2 --density 6 --json` | General, product/reasoning null, Hero+Features+CTA·civic blue/green·Outfit/Work Sans | 제품 일치 없음. 채택·persist하지 않음 |
| 좁힌 재검색 `"community forum knowledge" --design-system -p AICHIVE --json` | Forum/Discussion Board 정확 정체성; thread/reply/vote/moderation 제약. OLED·영문 세리프·랜딩 추천 포함 | 목록·답글·평가·운영 맥락만 유효. 새 팔레트/서체/글로우/회원 통계/랜딩은 제품과 선택한 방향에 맞지 않아 제외 |
| `"focus not obscured" --domain ux -n 2 --json` | focus minimum AA와 enhanced AAA의 차이, 가려짐 방지 | 포커스·앵커 여백과 스크롤 영역을 검토. AAA를 AA 의무로 표기하지 않음 |
| `"Korean IME search composition" --domain ux -n 2 --json` | IME composition Enter와 no-results | 검색을 네이티브 form/submit으로 유지. 불필요한 Enter 가로채기를 새로 넣지 않음 |
| `"loading error navigation" --stack nextjs -n 2 --json` | loading.tsx, error.tsx | 기존 라우트 상태 화면을 기존 버튼/링크 문법과 맞춤 |
| `"mobile input font size" --domain ux -n 2 --json` | mobile keyboards, readable font size | 이메일 키보드·자동완성, 본문/입력 크기, 좁은 화면 재검토 |

글자·구조·상태·키보드 조작이 문제를 해결하는지 확인했다. 의미 없는 수식어·장식 카드·유행 색·입장 애니메이션을 추가하지 않았다. 44px는 웹 조작 편의 목표이며 WCAG의 24 CSS px·예외 조건과 구분한다. 전체 WCAG 적합성이나 사용성 실험에 따른 효과 수치를 주장하지 않는다. 비공개 근거 이미지에는 일반 이미지 캐싱/최적화를 적용하지 않으며 기존 no-store/권한 경계를 유지한다.

## 적용한 개선

- 공통: 브라우저의 작은 기본 글자에서도 읽기 기준을 16px 이상으로 유지하고 더 큰 사용자 설정을 존중한다. 폼 입력 글자가 작은 라벨 크기를 상속하지 않게 했다. 모바일 기본 메뉴 5개는 동등한 열로 정리하고 브랜드 설명은 더 읽기 쉽게 했다.
- 폼·상태: 비활성 상태를 무조건 대기 커서로 표시하지 않고 실제 busy와 구분한다. 앵커/프로그램 초점·스크롤 영역의 여백, 체크박스의 기존 액션 색을 맞췄다. 로딩·예외·404에는 일관된 읽기 폭·버튼·다른 화면으로의 복구를 제공한다.
- 로그인: 입력 목적에 맞는 자동완성·이메일 키보드, 비밀번호 바로 아래 복구 링크, 중복 없는 가입/공개 공지 이동, 처음 로그인하는 사람의 메일 확인 안내를 제공한다.
- 회원가입: 일반 이메일 가입 가능 안내, 확인 링크를 같은 브라우저에서 여는 조건, 회원 인증의 별도 역할을 구분한다. 요청 후에는 입력 폼 대신 메일 확인 단계를 먼저 읽고, 다른 주소 입력과 재요청은 펼쳐서 사용한다. 안전한 발송 메시지와 서버 계약은 그대로다.
- 비밀번호: 입력 라벨과 표시 버튼을 분리해 접근 가능한 이름이 중첩되지 않게 하고, 로그인/생성에 맞는 도움말·표시 상태 이름을 사용한다. 값·길이·자동완성·붙여넣기 동작은 유지한다.
- Q&A·알림: 반복되는 답변 수 링크는 어떤 질문의 답변인지 읽기 도구에서 식별되게 한다. 모바일 질문 목록의 작성 버튼은 제목 옆으로 옮겨 본문을 덮지 않게 했다. 알림 버튼의 긴 문장은 시작점 정렬로 읽기 쉽게 한다. 미리보기 데이터 공개는 확장하지 않는다.
- 시간표: 닫힌 이전 필터가 검색 제출 뒤 초점을 가져가는 경로를 제거한다. 필터 패널 식별자를 컴포넌트별로 분리하고 실제 존재하는 패널을 연결한다. 검색 중 표시된 자료가 이전 결과임을 알리고 실패 뒤 재시도를 안내한다. 기존 `#course-search-title` 앵커와 과목 선택/저장 계약은 유지한다.

## 전체 41개 페이지의 적용 범위

모든 행에 공통 글자 기준·헤더·초점·상태 처리가 적용된다. 아래는 추가로 영향을 받는 기존 표면과 보존할 동작이다. 이 목록은 전체 경로의 소스 검토 범위이며 41개 실제 인증 작업을 모두 실행했다는 뜻이 아니다.

| 페이지 경로 | 적용·보존 판단 |
|---|---|
| `/` | 기존 전체 공지 리다이렉트 보존 |
| `/login` | 입력/복구/가입 이동 집중, 안전한 next 보존 |
| `/signup` | 입력과 메일 확인 단계, 일반 메일·회원 인증 구분 |
| `/forgot-password` | 공통 인증 폼·로그인 복귀; 요청/재요청 계약 보존 |
| `/account` | 프로필 진입 리다이렉트 보존 |
| `/account/profile` | 공통 폼 입력 크기·헤더, 닉네임/인증/운영 권한 축 보존 |
| `/account/reset-password` | 비밀번호 입력 라벨/생성 도움, 복구 세션 규칙 보존 |
| `/account/withdraw` | 공통 폼 글자·위험 조치 확인과 작성물 안내 보존 |
| `/account/notifications` | 긴 알림 버튼 정렬, 읽음/안 읽음 텍스트 보존. 제목 DTO 확장 제외 |
| `/account/admin` | 공통 글자/폼/헤더, 업무 목록과 권한별 진입 보존 |
| `/account/sanctions` | 글자/초점과 busy 구분, 기존 안전 사유·이의제기 보존 |
| `/account/verification` | 폼 입력 크기, 증빙 보호·단계·상태 안내 보존 |
| `/account/verification/reviewer` | 큐 검색 입력 크기, 현재 불러온 범위·필터/권한 보존 |
| `/account/verification/reviewer/[id]` | 심사 입력 크기/초점, 기존 증빙 접근·동시성·확인 보존 |
| `/admin/account-sanctions` | 큐 검색과 비활성 상태 구분, 기존 제한 정책 보존 |
| `/admin/account-sanctions/[id]` | 초점/글자 기준, 사유·조치 이력·버전 확인 보존 |
| `/notices` | 검색/선택 입력 글자·헤더, 개인 구독 피드 보존 |
| `/notices/all` | 검색/선택 입력 글자·메뉴, 제목/게시일/최초 확인일 보존 |
| `/notices/detail/[id]` | 공통 글자/초점, 기존 metadata·원문 계약 보존 |
| `/notices/sources` | 공통 탐색/글자, 출처 상태와 구독 권한 보존 |
| `/notices/sources/[id]` | 필터 입력·초점, 출처별 제목 목록/복귀 보존 |
| `/notices/requests` | 폼 입력 크기, 기존 출처 요청/취소 확인 보존 |
| `/notices/manage` | 폼·큐 검색 글자, 허용 출처/기본 구독 관리 보존 |
| `/qna` | 검색 입력 크기·답변 링크 이름, 분야/검색/페이지 보존 |
| `/qna/new` | 입력 글자/초점, 1시간 초안·시간표 첨부·자격 보존 |
| `/qna/my-posts` | 공통 탐색·답변 링크가 쓰이는 표면, 내 글 조회 범위 보존 |
| `/qna/[id]` | 공통 폼/초점·비활성 구분, 평가/채택/작성자 동작 보존 |
| `/qna/[id]/edit` | 폼 글자, 첫 답변 잠금·초안/실패 보존 |
| `/qna/[id]/delete` | 폼·확인 구분, 답변 없는 질문 삭제 규칙 보존 |
| `/qna/[id]/history` | 공통 글자/탐색, 불변 이력·현재/과거 구분 보존 |
| `/qna/[id]/answers/[answerId]` | 공통 글자·폼·알림 맥락, 답변/댓글 권한 보존 |
| `/qna/[id]/answers/[answerId]/edit` | 폼 글자, 답변 유형·근거·버전 계약 보존 |
| `/qna/[id]/answers/[answerId]/comments` | 폼 글자·초점, 댓글/삭제 확인 보존 |
| `/qna/[id]/answers/[answerId]/history` | 공통 읽기 기준, 불변 수정 이력 보존 |
| `/qna/[id]/answers/[answerId]/revisions/[revisionId]` | 공통 읽기 기준, 과거 평가/채택 스냅샷 보존 |
| `/qna/reports` | 폼 글자/탐색, 내 신고/보충·접수 식별 보존 |
| `/qna/reports/new` | 폼 입력 크기/초점, 공개/내부 사유·필드 오류 보존 |
| `/qna/my-actions` | 폼 입력 크기, 조치 확인과 재검토·복귀 보존 |
| `/qna/moderation` | 큐 입력 크기·상태 구분, 기존 불러온 범위 검색 보존 |
| `/qna/moderation/[id]` | 폼 글자·초점, 대상·공개 사유/내부 사유·확인 보존 |
| `/timetable` | 필터 초점·검색 상태·이메일 로그인 진입, 앵커·초안·저장 계약 보존 |

추가 전역 상태 `loading.tsx`, `error.tsx`, `not-found.tsx`도 수정했다. 상태/권한 정책, 수집, SQL, 외부 연동 변경은 포함하지 않는다. `docs/PROJECT_STATE.md`는 main 상태의 기록이므로 브랜치 진행 기록으로 수정하지 않는다.

## 검증과 남은 한계

정확한 결과·테스트 수·커밋은 [근거 파일](../../harness/evidence/117-uiux-promax.md)에 기록한다. 합성 미리보기는 실서비스 인증·메일 발송·증빙·관리 POST의 성공을 증명하지 않는다. 실제 Whale 관리자 읽기 관찰과 수정된 로컬 화면 관찰을 구분하며, 원격 merge/deploy는 이 과업에서 수행하지 않는다.
