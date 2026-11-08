---
name: AICHIVE
description: "세 기본색과 SUIT로 공지와 Q&A의 검색·읽기·작성을 잇는 캠퍼스 피드"
colors:
  paper: "#ffffff"
  ink: "#202124"
  red: "#c8102e"
typography:
  headline:
    fontFamily: '"SUIT Variable", -apple-system, BlinkMacSystemFont, "Segoe UI", "Apple SD Gothic Neo", "Malgun Gothic", Roboto, sans-serif'
    fontSize: "1.75rem"
    fontWeight: 700
    lineHeight: 1.45
    letterSpacing: "-.02em"
  headline-notices:
    fontSize: "1.75rem"
    fontWeight: 700
    lineHeight: 1.4
    letterSpacing: "-.02em"
  section:
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.6
  title:
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.65
  feed-title:
    fontSize: "1.0625rem"
    fontWeight: 700
    lineHeight: 1.65
  body:
    fontFamily: '"SUIT Variable", -apple-system, BlinkMacSystemFont, "Segoe UI", "Apple SD Gothic Neo", "Malgun Gothic", Roboto, sans-serif'
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.65
  body-reading:
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.85
  excerpt:
    fontSize: ".9375rem"
    fontWeight: 400
    lineHeight: 1.7
  label:
    fontSize: ".875rem"
    fontWeight: 700
    lineHeight: 1.65
  meta:
    fontSize: ".875rem"
    fontWeight: 400
    lineHeight: 1.7
  feed-meta:
    fontSize: ".8125rem"
    fontWeight: 400
    lineHeight: 1.65
  navigation:
    fontSize: ".9375rem"
    fontWeight: 500
    lineHeight: 1.35
  answer-count:
    fontSize: ".875rem"
    fontWeight: 700
    lineHeight: 1.3
  answer-count-label:
    fontSize: ".75rem"
    fontWeight: 400
    lineHeight: 1.65
rounded:
  control: "12px"
  pill: "24px"
  panel: "0px"
spacing:
  xs: ".5rem"
  sm: ".75rem"
  md: "1rem"
  lg: "1.5rem"
  xl: "2rem"
components:
  button-primary:
    backgroundColor: "{colors.red}"
    textColor: "{colors.paper}"
    rounded: "{rounded.control}"
    padding: ".7rem 1.1rem"
  button-secondary:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: ".7rem 1.1rem"
  input-search:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    padding: ".65rem .8rem"
  navigation-current:
    textColor: "{colors.red}"
    typography: "{typography.navigation}"
    padding: ".65rem .75rem"
  category:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: ".5rem .85rem"
  category-current:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.red}"
    rounded: "{rounded.pill}"
    padding: ".5rem .85rem"
  reading-section:
    textColor: "{colors.ink}"
    rounded: "{rounded.panel}"
    padding: "1.5rem 0"
---

# Design System: AICHIVE

## Existing journey feedback — Task #119

[Impeccable capability analysis and all-route dispositions](docs/design/119-impeccable.md) document the refinement. Shared forms describe request progress, with explicit login/mail states. Validation summaries name the input task and receive visible focus; invalid fields retain text errors with a stronger boundary. Confirmation repeats the original submit action, supports Escape/back with focus return, and preserves revalidation and native POST. Guest signup and login share the existing validated return destination. Source-search empty states offer a reset that preserves page size. Existing SVG external-link affordances are reused. The approved palette, type, reading structure and service authority remain unchanged.

## Existing screen refinement — Task #117

The user's 2026-11-09 direction keeps clear typography, lists and journeys within the approved campus feed identity. [Upstream analysis and all 41 route dispositions](docs/exec-plans/117-uiux-review.md) explain the applied UI UX Pro Max guidance and excluded visual recommendations. [Task/evidence](harness/tasks/117-uiux-promax.md) own implementation and verification status.

- The root reading baseline is at least 16px (`max(100%, 16px)`), retaining larger browser default preferences. Body/input text remains one rem; smaller labels and metadata remain distinct. Native browser zoom stays available.
- Below 600px the five primary destinations share equal-width columns; text can wrap when enlarged. Brand support text uses the existing .8125rem metadata step. Section navigation keeps its existing wrapping behavior.
- Login/signup/recovery use a 32rem maximum frame, persistent labels, contextual password recovery, one primary form action and concise alternative account/public-reading links. Same-browser email confirmation and separate member verification remain explicit. Additional help uses native details.
- Password fields use a separate explicit label, associated helper/error text and a named pressed-state display toggle. Login uses current-password and username autofill; creation uses new-password and email autofill.
- Shared loading/error/404 surfaces use the existing heading scale, bounded reading width and 44px recovery actions. Disabled availability and actual busy states have distinct cursor feedback.
- Anchors and keyboard destinations receive scroll margin; scrollable regions receive scroll padding. The timetable's public search anchor is preserved and filter panels use instance-specific IDs.

No new base colors, fonts, image assets or decorative motion are introduced. The modal backdrop's existing black transparency and legacy inactive CSS values remain local exceptions; they are not promoted to new tokens. The detector's mobile 1.5rem heading signals correspond to the already documented mobile headline step below.

## Overview

**Creative North Star: "캠퍼스 피드"**

한 가지 한국어 UI 서체와 세 기본색으로 검색·읽기·작성을 잇는다. 글자 역할, 여백과 가로 구분선이 정보를 묶고 조작 요소에는 분명한 경계와 둥근 모서리를 둔다. 상태·권한·처리 결과는 구체적인 한국어 문장으로 설명한다.

2026-10-31 사용자가 선택한 제안 2를 현재 구현에 반영한 기록이다. 이전 차콜 전용 방향을 대체한다. 공지·Q&A의 구성은 [표면 계약](.impeccable/surfaces/src-app-notices.md)에 두며, 공통 토큰이 적용되는 계정·운영 화면의 서비스와 권한은 바꾸지 않는다.

**Key Characteristics:**

- 종이·잉크·학교 레드의 세 기본색과 명시적인 상태 문구.
- SUIT의 한국어 위계, 전체 제목과 안전한 긴 문자열 줄바꿈.
- 평평한 읽기 영역과 가로 구분선, 둥근 조작 경계.
- 보이는 라벨, 네이티브 입력·선택·펼침과 현재 위치 표시.

소스 근거는 [전역 토큰](src/app/globals.css), [헤더](src/app/auth/entry.module.css), [탐색](src/app/route-nav.module.css), [공지](src/app/notices/notices.module.css), [Q&A](src/app/qna/qna.module.css), [질문 피드](src/app/qna/question-feed.tsx), [계정 양식](src/app/(auth)/form.module.css)이다. 구현 기준은 commit `79e0d40a66134c4d524902aaf4a6f58091096683`이다.

**검증 범위:** 구현 커밋의309 tests·focused checks·build와 증거 head514acbbc의CI가 통과했다. 브라우저 접근이 복구된 뒤 [최종 일반 화면 캡처](.impeccable/review/85/final/README.md)로 PC·390·341·320px의 안정된 SUIT 로딩과 양쪽 여백, 목록·어두운 화면·빈 상태·키보드 포커스, 실제 공지/Q&A GET과 긴 상세320px를 관측했다. 이전 전체 페이지 캡처의 오른쪽 경계 문제는 일반 화면의 좌표·이미지로 구분해 기록했으며 소스 여백을 임의로 바꾸지 않았다. 최종 시각 판정은 독립 검토와 [Task #85](harness/tasks/85-campus-feed.md), [증거](harness/evidence/85-campus-feed.md)를 따른다. 이전 실패와 Task #71·선택안 캡처는 역사적·비교 참고다. 새 제품용 래스터 에셋은 없다.

## Colors

frontmatter의 세 기본색만 사용한다. 의미 변수는 새 색을 만들지 않고 이 기본색에 연결된다. frontmatter 컴포넌트 색은 밝은 모드 기본값이며, 실제 상태와 어두운 모드는 CSS 의미 변수를 따른다.

### Primary

- **학교 레드 — red:** 밝은 바탕의 강조·현재 탐색·오류·주의와 주요 제출·위험 동작의 채움.
- **행동 쌍 — action / on-action:** 두 모드 모두 레드 채움과 paper 글자. action-hover도 같은 레드다.

### Neutral

- **종이 — paper:** 밝은 모드의 페이지·필드 바탕, 어두운 모드의 글자·경계.
- **잉크 — ink:** 밝은 모드의 제목·본문·메타·경계, 어두운 모드의 페이지·필드 바탕.

밝은 모드에서 bg·card·surface-subtle·accent-soft·상태 soft는 paper, text·muted·line·control-border·success·info는 ink다. accent·danger·warning·new와 danger-action은 red, accent-hover는 ink다.

`prefers-color-scheme: dark`에서 읽기 바탕과 soft는 ink, 글자·경계·accent·accent-hover·danger·warning·new·success·info는 paper로 바뀐다. red·action·action-hover·danger-action·on-action은 유지한다.

**The Three Base Colors Rule.** 새 의미색이나 중간 회색을 추가하지 않는다. 상태 문구, 굵기, 경계와 기존 status·alert·aria-current·aria-pressed 의미를 함께 사용한다.

**The Paired Action Rule.** 채운 행동은 action과 on-action을 함께 사용한다. 어두운 모드에서도 레드 채움과 흰 글자 쌍을 유지하고 작은 레드 글자를 잉크 바탕에 놓지 않는다.

## Typography

**Display / Body Font:** SUIT Variable과 시스템 산세리프 fallback. 별도 장식 디스플레이 서체는 없다.

SUIT 2.0.5를 `next/font/local`로 제공하며 가변 굵기 범위(100–900), `swap`과 fallback을 유지한다. 라이선스·출처·해시는 [폰트 에셋 기록](src/app/fonts/README.md)에 있다. frontmatter의 논리 패밀리명은 Next가 생성하는 내부 이름과 구별한다.

### Hierarchy

- **Headline:** 페이지 제목. 모바일에서는 (1.5rem)이며 공지와 Q&A의 행간 차이를 유지한다.
- **Section / Title:** 공지 섹션과 Q&A 소제목. 본문 크기의 결과 제목 등 문맥별 차이는 해당 모듈을 따른다.
- **Feed title:** 공지와 질문의 전체 제목. 모바일에서는 (1rem)이다.
- **Body / Body reading:** 기본 본문과 장문. Q&A 장문 폭은 (70ch), 상세 제목은 (38ch)까지다. 사용자 본문 개행은 `pre-wrap`으로 보존한다.
- **Excerpt:** 질문 목록의 두 줄 발췌. 모바일에서는 (.875rem)이며 전체 본문은 상세에서 읽는다.
- **Label / Meta / Feed meta:** 필드 이름, 공지 메타, 질문 분류·작성 정보와 보조 제어. 기존 상세·계정의 개별 크기를 새 공통 단계로 확장하지 않는다.
- **Navigation / Answer count:** 현재 탐색은 굵기(700)와 아래 선을 더한다. 답변 수는 숫자와 “답변” 또는 “답변 대기” 문구를 함께 둔다.

**The Korean Reading Rule.** 한국어는 `word-break: keep-all`을 기본으로 하되 긴 단어·URL은 `overflow-wrap: anywhere`로 감싼다. 전체 제목을 한 줄 말줄임으로 바꾸지 않는다.

제목의 `balance`, 문단의 `pretty`는 보조 처리다. 편집 필드는 일반 줄바꿈을 사용하며 지원이 없어도 읽혀야 한다.

## Layout

헤더와 공지·Q&A 셸의 최대 외곽 폭은 feed-width에 좌우 여백(각 1.5rem)을 더한 값이다. 읽기 열은 (760px), 모바일 좌우 여백은 (1rem)이다. 기존 계정 양식 폭(36rem), 넓은 양식 폭(54rem)은 유지한다.

검색 다음 한 열의 피드로 이어진다. 질문 행은 본문과 답변 수 열(3.5rem), 모바일에서는 (3rem)을 사용한다. 공지 행은 제목·메타와 원문 링크를 나누고 모바일에서는 제목이 전체 열을 차지한다.

검색은 입력과 버튼의 모서리를 이어 붙인다. Q&A 분야 링크는 줄바꿈하며 검색어를 보존하고 페이지를 초기화한다. 검색 제출은 선택 분야를 보존한다. 공지 출처·분류, 수동 새로고침과 수집 상태는 기존 기능과 펼침을 유지한다.

공통 헤더·Q&A·계정 전환점은 (600px), 공지는 (650px)다. 좁은 헤더는 브랜드 아래 탐색 전체 행을 둔다. Q&A 제목 옆 작성 동작은 (420px) 이하에서 다음 행으로 이동한다. 일반 버튼·필드·피드 제목·분야 링크는 최소 높이(44px), 검색 입력·버튼은 (48px)이다. 탐색·페이지 이동의 줄바꿈을 유지한다.

이는 소스 규칙이다. PC·320/341/390px 목록의 실제 폭·양쪽 여백·안정된 폰트와 Q&A 검색 버튼의 포커스를 관측했다. 공지 출처·분류 제출과 긴 상세320px의 URL·평가 영역·폼도 합성 화면에서 확인했다. 확대 및 실인증·실데이터 POST는 이 표본 검증 범위에 포함하지 않는다.

## Elevation & Depth

공통 읽기 화면은 그림자가 없다. 여백과 가로 구분선(1px), 글자 위계로 구조를 만든다. 키보드 포커스는 accent 외곽선(2px)과 간격(3px)이다. 본문 건너뛰기는 포커스 때 나타난다.

**The Flat Surface Rule.** 문서와 목록은 여백·가로 구분선으로 묶는다. 장식용 패널 외곽이나 그림자를 공통 기본값으로 추가하지 않는다.

색 전환은 reduced motion을 요청하지 않은 경우에만 (.16s ease-out) 적용된다. 입장·스크롤 애니메이션은 없다.

## Shapes

버튼·입력은 control, Q&A 분야 링크는 pill을 쓴다. 연결된 검색은 입력 왼쪽과 버튼 오른쪽에만 control 모서리를 둔다. 문서·질문·답변은 둥근 외곽 대신 구분선을 쓴다. 기존 필터 표시·첨부 이미지 등 모듈별 예외를 공통 radius 단계로 승격하지 않는다.

## Components

### Buttons

주요 제출·작성·원문 동작은 레드 채움과 paper 글자, 보조 동작은 card 바탕과 text·control-border다. Q&A 패딩은 frontmatter를 따르며 공지·계정 차이는 해당 모듈에 남아 있다. 굵기는 (600), disabled는 투명도(.6)와 대기 커서다.

### Inputs / Fields

보이는 라벨, control-border와 card 바탕을 사용한다. placeholder는 라벨을 대체하지 않는다. 검색은 네이티브 GET search, 선택은 select, 장문은 세로 크기 조절 가능한 textarea다. 피드 검색은 연결된 입력·버튼이며 포커스 외곽선을 유지한다.

### Navigation

현재 위치는 `aria-current="page"`, accent 글자·아래 선과 굵기로 표시한다. hover는 밑줄이다. 모바일에서는 브랜드 아래의 보이는 상단 탐색으로 줄바꿈한다.

### Chips / Labels

Q&A 분야는 조작 가능한 pill 링크다. 선택 시 accent 글자·테두리, 밑줄, 굵기와 `aria-current`를 함께 사용한다. 답변 종류와 작성 정보는 배경 없는 정적 라벨이다. 공지 적용 필터는 details를 접어도 summary 안의 테두리 칩으로 읽힌다.

마이페이지는 프로필과 인증 상태를 한 카드에 묶는다. 인증이 필요한 회원의 주요 동작은 레드 채움과 paper 글자를 사용한다. 휴대폰 푸시는 이 기기의 스위치와 종류별 체크박스를 함께 표시한다. 회원 인증 심사는 경로를 표시하고, 인증 취소 전에 확인 화면을 제공한다.

### Cards / Containers

질문·답변·폼은 구분선과 세로 여백을 가진 읽기 영역이다. 제목·본문을 반복된 장식 카드로 감싸지 않는다. 공지 제목은 안전한 기존 원문 링크를 유지하고 별도 원문 동작에는 기존 inline SVG를 사용한다.

### Feed Rows

전체 제목을 먼저 읽고, 질문은 두 줄 발췌와 작성 정보를 이어서 보여준다. 답변 수와 “답변 대기”는 질문 행 하단에서 답변 목록으로 연결한다. 공지 행에는 출처와 게시일 또는 최초 확인일을 표시한다. 마이페이지는 프로필 다음에 자주 쓰는 세 가지 바로가기를 배치하고, 커뮤니티와 계정 설정은 각각 목록으로 묶는다.

### Feedback

상태 문장과 가로 구분선으로 결과를 알린다. 성공·정보는 기존 `status`, 오류는 기존 `alert` 역할을 유지한다. 답변 대기·채택·권한·제한·처리 결과를 보이는 한국어로 설명한다.

도움 평가·정보 현재성은 경계 있는 실제 버튼이며 `aria-pressed`를 유지한다. 도움 평가 선택은 action·on-action, 현재성 선택은 accent 경계와 굵기를 사용한다. 기존 펼침·평가 의미와 작성자·운영자 접근 규칙은 그대로다.

## Do's and Don'ts

### Do:

- **Do** paper·ink·red만 기본색으로 사용하고 두 모드의 의미 변수 연결을 함께 유지한다.
- **Do** action·on-action을 짝으로 사용하고 레드 채움의 흰 글자를 유지한다.
- **Do** SUIT와 fallback, 전체 한국어 제목과 긴 문자열의 안전한 줄바꿈을 유지한다.
- **Do** 보이는 라벨, 키보드 포커스, 현재 위치와 구체적인 상태 문구를 함께 제공한다.
- **Do** 평평한 읽기 영역과 둥근 조작 경계를 구별하고 모바일 상단 탐색을 보이게 둔다.

### Don't:

- **Don't** 새로운 의미색·중간 회색이나 장식용 카드·그림자를 공통 기본값에 추가하지 않는다.
- **Don't** 작은 레드 글자를 잉크 바탕에 놓거나 색만으로 상태·선택을 전달하지 않는다.
- **Don't** 정적 라벨을 선택 버튼처럼 꾸미거나 보조 동작을 주요 제출과 같은 채운 버튼으로 올리지 않는다.
- **Don't** 이전 캡처·선택안 캡처·빌드 통과를 현재 렌더 검증으로 기록하지 않는다.

남아 있는 전역 레거시·terminal 스타일과 모듈별 소수 크기·모서리는 이번 공통 규칙으로 정착시키지 않는다. 합성 화면의 최종 finish 판정은 [독립 검토](harness/evidence/85-campus-feed-review.md)의 ship이며, 전체 접근성 적합성·실인증·POST·hydration·배포 승인을 대신하지 않는다.

