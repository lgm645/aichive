---
name: AICHIVE
description: "글자·구분선·네이티브 조작으로 공지와 Q&A를 읽고 찾는 한국어 인터페이스"
colors:
  bg: "#ffffff"
  card: "#ffffff"
  text: "#202020"
  muted: "#626262"
  line: "#d8d8d8"
  accent: "#252525"
  accent-soft: "#f1f1f1"
  accent-hover: "#000000"
  action: "#252525"
  action-hover: "#444444"
  on-action: "#ffffff"
  surface-subtle: "#f5f5f5"
  control-border: "#8a8a8a"
  danger: "#a32232"
  danger-action: "#9c2438"
  danger-soft: "#fff7f7"
  success: "#176b49"
  success-soft: "#f4f7f5"
  warning: "#805215"
  warning-soft: "#faf8f4"
  info: "#315776"
  info-soft: "#f4f6f8"
  bg-dark: "#151515"
  card-dark: "#151515"
  text-dark: "#ededed"
  muted-dark: "#b0b0b0"
  line-dark: "#3a3a3a"
  accent-dark: "#ededed"
  accent-soft-dark: "#242424"
  accent-hover-dark: "#ffffff"
  action-dark: "#ededed"
  action-hover-dark: "#d4d4d4"
  on-action-dark: "#151515"
  surface-subtle-dark: "#202020"
  control-border-dark: "#858585"
  danger-dark: "#ffa6b3"
  danger-soft-dark: "#2c1b1e"
  success-dark: "#8edab0"
  success-soft-dark: "#142c20"
  warning-dark: "#efc48b"
  warning-soft-dark: "#302414"
  info-dark: "#a6cdec"
  info-soft-dark: "#182937"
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
  title:
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.65
  notice-title:
    fontSize: "1rem"
    fontWeight: 700
    lineHeight: 1.75
  body:
    fontFamily: '"SUIT Variable", -apple-system, BlinkMacSystemFont, "Segoe UI", "Apple SD Gothic Neo", "Malgun Gothic", Roboto, sans-serif'
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.65
  body-reading:
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.85
  label:
    fontSize: ".875rem"
    fontWeight: 700
    lineHeight: 1.65
  meta:
    fontSize: ".875rem"
    fontWeight: 400
    lineHeight: 1.7
  navigation:
    fontSize: ".9375rem"
    fontWeight: 500
    lineHeight: 1.35
rounded:
  control: "4px"
  panel: "0px"
spacing:
  xs: ".5rem"
  sm: ".75rem"
  md: "1rem"
  lg: "1.5rem"
  xl: "2rem"
components:
  button-primary:
    backgroundColor: "{colors.action}"
    textColor: "{colors.on-action}"
    rounded: "{rounded.control}"
    padding: ".7rem 1.1rem"
  button-primary-hover:
    backgroundColor: "{colors.action-hover}"
    textColor: "{colors.on-action}"
  button-secondary:
    backgroundColor: "{colors.card}"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
    padding: ".7rem 1.1rem"
  input-search:
    backgroundColor: "{colors.card}"
    textColor: "{colors.text}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: ".65rem .8rem"
  navigation-current:
    textColor: "{colors.text}"
    typography: "{typography.navigation}"
    padding: ".65rem .75rem"
  answer-badge:
    textColor: "{colors.muted}"
    size: ".875rem"
  reading-section:
    textColor: "{colors.text}"
    rounded: "{rounded.panel}"
    padding: "1.5rem 0"
---

# Design System: AICHIVE

## Overview

**Creative North Star: "읽기 쉬운 학교 아카이브"**

차콜과 한 가지 한국어 UI 서체로 검색·읽기·작성을 연결한다. 종이 문서처럼 제목, 본문, 여백과 가로 구분선이 정보를 묶고 조작 가능한 요소는 작은 모서리와 분명한 경계를 갖는다. 공지·Q&A·계정·운영 화면이 같은 어휘를 사용한다.

2026-10-29 승인된 B 방향의 정제이며 학교 레드·Gothic A1은 이전 시안이다. 화면의 위계는 글자 역할과 실제 기능으로 만든다. 상태·권한·처리 결과에는 구체적인 한국어 문장을 붙인다.

**Key Characteristics:**

- 차콜 행동색과 명확히 분리한 의미색.
- SUIT의 제목·본문·메타정보 위계와 긴 한국어의 자연스러운 줄바꿈.
- 여백·가로 구분선으로 이어지는 평평한 읽기 영역.
- 보이는 라벨, 네이티브 입력·선택·펼침, 밑줄로 드러나는 현재 위치.

근거는 현재 `src/app/globals.css`, `layout.tsx`, `route-nav.module.css`, `notices/notices.module.css`, `qna/qna.module.css`, `(auth)/form.module.css`와 관련 TSX다. 범위는 [표면 브리프](.impeccable/surfaces/src-app-notices.md), 서체 후보·에셋·적용 근거는 [UI 설계 분석](docs/design/71-ui-engineering.md)을 따른다.

**검증 근거:** 현재 소스로 만든 합성 프리뷰의 새 데스크톱·모바일·320px·어두운 모드 캡처와 관측값은 [정제본 증거](.impeccable/review/refinement/README.md)에 있다. 실제 보이는 Codex 패널은 (528×650px), 콘텐츠 폭은 (513px)였으며 숨겨진 기본 (1280×720px) 뷰포트와 구별한다. 긴 한국어·URL·사용자 개행, 루트 글자 크기 두 배(32px), 사용자 글자 간격, fallback, 네이티브 GET 검색·펼침·키보드 포커스를 표본 화면에서 확인했다. 200% 글자는 브라우저 200% 확대와 구별한다. [최종 리뷰](.impeccable/review/refinement-browser-review.md)는 최초 전체 리뷰의 세 수정 항목이 해결되고 회귀가 관측되지 않아 해당 수정 범위를 `ship`으로 판정했다. 합성 역할은 hydration·서버 권한·인증된 POST를 입증하지 않으며, 이 기록은 전 상태 접근성 검증이나 서체 우열·사용자 연구·CI 통과·배포 승인을 주장하지 않는다.

## Colors

중성 행동색이 읽기 흐름을 유지하고 의미색이 결과와 주의를 구별한다. 정확한 값은 frontmatter가 기준이다.

### Primary

- **차콜 행동 — action / action-hover / on-action:** 주요 제출·저장·원문 동작. 어두운 모드에서는 밝은 행동 면과 어두운 글자로 함께 전환한다.
- **차콜 강조 — accent / accent-soft / accent-hover:** 링크·포커스·선택 상태. 현재 탐색은 text의 밑줄과 굵기로 표시한다.

### Neutral

- **읽기 바탕 — bg / card / surface-subtle:** 페이지와 필드, 제한적인 hover·선택 면. 페이지와 콘텐츠의 바탕은 같은 중성색이다.
- **본문과 보조 정보 — text / muted:** 제목·본문과 날짜·설명.
- **구분선과 입력 경계 — line / control-border:** 문서 경계와 조작 가능한 필드의 경계를 구별한다.

성공·채택은 success, 주의는 warning, 정보는 info, 오류는 danger로 표시한다. soft 색은 실제 상태 안내가 필요할 때만 사용한다. 위험 동작은 danger-action과 흰 글자를 사용하며 이 행동색은 어두운 모드에서도 유지된다. `--new`는 각 모드의 success와 같은 값이다.

`prefers-color-scheme: dark`가 `-dark` 값을 대응하는 기본 CSS 변수에 적용한다. 별도 dark 값이 없는 토큰은 기본값을 유지한다.

**The Paired Action Rule.** 채운 행동의 배경과 글자는 action과 on-action을 함께 사용한다. 어두운 모드에서도 흰 글자를 고정하지 않는다.

## Typography

**Display / Body Font:** SUIT Variable과 시스템 산세리프 fallback. 별도 장식 디스플레이 서체는 없다.

SUIT 2.0.5를 `next/font/local`로 제공한다. 가변 굵기 범위는 (100–900), 공통 UI는 주로 (400 / 500 / 600 / 700)을 사용한다. `swap`과 fallback을 유지한다. 라이선스·출처·해시는 [폰트 에셋 기록](src/app/fonts/README.md)에 있다. 흔치 않은 글리프는 시스템 fallback을 사용할 수 있다.

최적화된 Next 빌드에서도 생성된 SUIT 패밀리, 로드 완료 상태와 `/_next/static/media`의 WOFF2 요청을 [별도 확인](.impeccable/review/refinement/next-font-proof.json)했다. frontmatter의 패밀리명은 소스의 논리 이름이며 Next가 생성하는 내부 패밀리명과 구별한다. SUIT·Pretendard 비교 캡처는 같은 조건의 정성적 표본이며 읽기 속도나 선호도 우열의 근거가 아니다.

### Hierarchy

- **Headline / headline-notices:** 페이지 제목. 좁은 화면에서는 (1.5rem), 공지와 Q&A·계정은 각자의 행간을 유지한다.
- **Title / notice-title:** Q&A 소제목과 공지 행 제목. 공지 행은 본문 크기에서 굵기·행간으로 구분한다. 공지 섹션 제목은 (1.125rem), Q&A 목록 질문은 (1.0625rem)이다.
- **Body / body-reading:** 기본 본문과 Q&A 장문. 장문 폭은 (70ch), 상세 제목은 (38ch)까지다. 입력한 본문 개행은 `pre-wrap`으로 보존한다. 공지 영역 기본 행간은 (1.7), 계정 문단·목록은 (1.8)이다.
- **Label / meta / navigation:** 필드 이름, 공지 메타정보, 공통 탐색. 현재 탐색 굵기는 (700)이다. Q&A 일부 메타는 (.85rem), 부가 수집 정보·원문 링크 등에는 (.8125rem)이 남아 있다. 이를 모든 메타의 기본 크기로 확장하지 않는다.

**The Korean Reading Rule.** 한국어는 `word-break: keep-all`을 기본으로 하되 긴 단어·URL은 `overflow-wrap: anywhere`로 감싼다. 긴 제목을 한 줄 말줄임으로 바꾸지 않는다.

제목의 `balance`, 문단의 `pretty`는 보조 처리다. 편집 중인 필드는 일반 줄바꿈을 사용한다. 지원이 없어도 기본 줄바꿈으로 읽혀야 한다.

## Layout

헤더와 공지·Q&A의 최대 너비는 (1120px), 기본 좌우 여백은 (1.5rem)다. 계정 양식은 (36rem), 넓은 양식은 (54rem)를 사용한다. Q&A 장문은 전체 컨테이너보다 좁게 읽힌다.

검색·목록·상세는 단일 읽기 흐름으로 이어지고 필요한 곳만 두 열을 쓴다. 공지 검색은 줄바꿈 가능한 flex 행이며 필드의 기준 폭은 (12rem)이다. 글자·버튼이 함께 들어갈 공간이 부족하면 버튼이 다음 행으로 내려가 입력 폭을 확보한다. 공지 행은 제목·메타와 원문 링크 두 열이며 좁은 화면에서는 제목이 전체 열을 사용한다. 페이지 이동은 컨트롤 전체를 줄바꿈하고 이전·현재 페이지·다음 문구 안에서는 줄바꿈하지 않는다.

공지 전환점은 (650px), 공통 탐색·Q&A·계정은 (600px)다. 모바일 좌우 여백은 (1rem), Q&A 검색과 두 열 정보는 한 열로 바뀌며 탐색은 줄바꿈한다. Q&A 정렬 라벨·선택은 최소 폭을 풀고 최대 폭을 부모 안으로 제한한다. 일반 버튼·필드는 최소 높이(44px), 공지 검색 입력·버튼은 (48px)이며 캡처 표본에서는 약(49px)로 측정했다. 루트 글자 크기 두 배의 320px 표본에서 공지·Q&A 문서 폭과 스크롤 폭이 같았다.

## Elevation & Depth

정제된 공통 화면에는 그림자나 떠오르는 hover 효과가 없다. 여백과 얇은 가로 구분선(1px)이 구조를 만든다. 필요한 상태만 중성 면이나 의미색을 쓴다. 키보드 포커스는 accent 외곽선(2px)과 간격(3px)이다.

본문 건너뛰기는 링크 자체 높이만큼 위로 이동해 숨기고 포커스 때 나타난다. 최대 폭을 화면 안으로 제한해 글자가 커져도 고정 거리 밖으로 새어 나오지 않는다.

**The Flat Surface Rule.** 문서와 목록은 여백·가로 구분선으로 묶는다. 장식용 패널 외곽이나 그림자를 공통 기본값으로 추가하지 않는다.

컨트롤의 색 전환은 reduced motion을 요청하지 않은 경우에만 (.16s ease-out) 적용된다. 입장 효과와 스크롤 애니메이션은 없다.

## Shapes

버튼·입력은 작은 모서리인 control을 사용한다. 문서·질문·답변 영역은 둥근 외곽을 없애고 위쪽 구분선과 세로 여백을 쓴다. 중첩 Q&A 영역은 다시 상자로 감싸지 않는다. 적용 필터는 기존 작은 모서리(5px)를 유지하며 답변 종류는 배경 없는 글자 라벨이다.

## Components

### Buttons

주요 동작은 채움, 보조 동작은 중성 바탕과 입력 경계다. Q&A 기준 패딩은 frontmatter를 따르고 공지·계정의 패딩 차이는 해당 모듈에 남아 있다. 공통 굵기는 (600), hover는 action-hover다. 보조 동작에는 별도 채움 hover가 없다. disabled는 투명도(.6)와 대기 커서를 사용한다.

### Inputs / Fields

보이는 라벨, control-border와 card 바탕을 사용한다. placeholder가 라벨을 대체하지 않는다. 검색은 네이티브 search, 선택은 select, 장문은 세로 크기 조절 가능한 textarea다. 포커스는 공통 외곽선을 쓴다.

### Navigation

현재 위치는 `aria-current="page"`, 굵기와 아래 선으로 표시한다. 둥근 채움 탭은 사용하지 않는다. hover에만 중성 면을 쓰며 모바일에서는 줄바꿈한다.

### Chips / Labels

답변 종류·분류는 muted 글자 라벨이다. 적용 필터는 네이티브 details의 summary 안에 남아 접힌 상태에서도 읽힌다. 정적 라벨을 선택 버튼처럼 만들지 않는다.

Q&A 목록·상세의 분류는 제목 아래 메타정보에 둔다. 제목 위의 별도 장식 문구로 올리지 않는다.

### Cards / Containers

질문·답변·폼은 가로 구분선과 세로 여백을 가진 읽기 영역이다. 공지 목록은 위·아래와 행 사이의 구분선을 쓰며 양옆의 장식 외곽은 없다. 제목을 온전히 줄바꿈하고 원문 링크에는 기존 inline SVG를 사용한다.

### Feedback

공지·Q&A 결과는 가로 구분선 사이의 문장과 의미색으로 표현한다. 성공·정보는 기존 `status`, 오류는 기존 `alert` 역할을 유지한다. 계정 안내에 필요한 의미색 면은 유지하되 모든 영역의 기본 바탕으로 확장하지 않는다.

도움 평가·정보 현재성 선택은 card 바탕과 control-border로 조작 경계를 표시한다. 현재성 선택은 `aria-pressed`와 accent-soft·accent 경계·굵기를 함께 바꾸고, 도움 평가 선택은 action·on-action을 함께 사용한다. 현재성은 네이티브 펼침으로 평가 수·의미·가능한 조작을 드러내며 정적 답변 종류 라벨과 구별한다.

## Do's and Don'ts

### Do:

- **Do** action과 on-action을 짝으로 사용하고 밝은 모드·어두운 모드의 값을 함께 유지한다.
- **Do** SUIT와 시스템 fallback, 한국어 어절 줄바꿈과 긴 문자열의 안전한 감싸기를 유지한다.
- **Do** 글자·여백·구분선으로 그룹을 만들고 조작 경계에 작은 모서리를 사용한다.
- **Do** 보이는 라벨, 키보드 포커스, 현재 탐색 위치와 구체적인 상태 문장을 유지한다.
- **Do** 글자가 커질 때 검색 필드와 버튼, 페이지 이동 컨트롤 전체가 줄바꿈할 공간을 남긴다.

### Don't:

- **Don't** 학교 레드·Gothic A1이나 반복되는 둥근 파스텔 카드를 현재 공통 기본값으로 되돌리지 않는다.
- **Don't** 보조 동작을 주요 저장·제출과 같은 채운 버튼으로 올리지 않는다.
- **Don't** 색만으로 선택·성공·주의·오류를 전달하거나 정적 라벨을 조작 요소처럼 꾸미지 않는다.
- **Don't** 이전 리뷰 캡처·빌드 통과를 현재 렌더 검증이나 서체 비교 결과로 기록하지 않는다.

현재 캡처와 관측값은 명시한 표본의 근거다. 대비 계산은 소스 토큰 계산이며 전체 상태의 접근성 적합성을 입증하지 않는다. 실인증·POST·hydration·운영 배포는 이 시각 문서의 검증 범위 밖이다. 오래된 전역 클래스와 사용하지 않는 terminal 스타일은 이번 공통 규칙으로 정착시키지 않는다. 문서화가 별도 finish 판정이나 배포 승인을 대신하지 않는다.

