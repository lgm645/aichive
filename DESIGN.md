---
name: AICHIVE
description: "경북대 AI전공의 공지와 Q&A를 읽고 찾는 일관된 한국어 인터페이스"
colors:
  bg: "#f6f7f9"
  card: "#ffffff"
  text: "#202833"
  muted: "#596472"
  line: "#dce1e8"
  accent: "#c8102e"
  accent-soft: "#fff0f3"
  accent-hover: "#a90d27"
  action: "#c8102e"
  action-hover: "#a90d27"
  on-action: "#ffffff"
  surface-subtle: "#eef1f5"
  control-border: "#a7b0bd"
  success: "#176b49"
  success-soft: "#eaf6ef"
  warning: "#805215"
  warning-soft: "#fff6e6"
  info: "#315776"
  info-soft: "#edf4fa"
  bg-dark: "#0f1115"
  card-dark: "#181b21"
  text-dark: "#e7e9ee"
  muted-dark: "#9aa1ad"
  line-dark: "#2a2e37"
  accent-dark: "#ff6b81"
  accent-soft-dark: "#2a1419"
  accent-hover-dark: "#ff9db0"
  surface-subtle-dark: "#232831"
  control-border-dark: "#697688"
  success-dark: "#8edab0"
  success-soft-dark: "#142c20"
  warning-dark: "#efc48b"
  warning-soft-dark: "#302414"
  info-dark: "#a6cdec"
  info-soft-dark: "#182937"
typography:
  headline:
    fontFamily: '"Gothic A1", -apple-system, BlinkMacSystemFont, "Segoe UI", "Apple SD Gothic Neo", "Malgun Gothic", Roboto, sans-serif'
    fontSize: "1.875rem"
    fontWeight: 700
    lineHeight: 1.5
    letterSpacing: "-.025em"
  headline-notices:
    fontFamily: '"Gothic A1", -apple-system, BlinkMacSystemFont, "Segoe UI", "Apple SD Gothic Neo", "Malgun Gothic", Roboto, sans-serif'
    fontSize: "1.875rem"
    fontWeight: 700
    lineHeight: 1.4
    letterSpacing: "-.025em"
  title:
    fontFamily: '"Gothic A1", -apple-system, BlinkMacSystemFont, "Segoe UI", "Apple SD Gothic Neo", "Malgun Gothic", Roboto, sans-serif'
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.7
  notice-title:
    fontFamily: '"Gothic A1", -apple-system, BlinkMacSystemFont, "Segoe UI", "Apple SD Gothic Neo", "Malgun Gothic", Roboto, sans-serif'
    fontSize: "1rem"
    fontWeight: 700
    lineHeight: 1.75
  body:
    fontFamily: '"Gothic A1", -apple-system, BlinkMacSystemFont, "Segoe UI", "Apple SD Gothic Neo", "Malgun Gothic", Roboto, sans-serif'
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.7
  body-reading:
    fontFamily: '"Gothic A1", -apple-system, BlinkMacSystemFont, "Segoe UI", "Apple SD Gothic Neo", "Malgun Gothic", Roboto, sans-serif'
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.9
  label:
    fontFamily: '"Gothic A1", -apple-system, BlinkMacSystemFont, "Segoe UI", "Apple SD Gothic Neo", "Malgun Gothic", Roboto, sans-serif'
    fontSize: ".875rem"
    fontWeight: 700
    lineHeight: 1.7
  meta-notices:
    fontFamily: '"Gothic A1", -apple-system, BlinkMacSystemFont, "Segoe UI", "Apple SD Gothic Neo", "Malgun Gothic", Roboto, sans-serif'
    fontSize: ".8125rem"
    fontWeight: 400
    lineHeight: 1.7
  navigation:
    fontFamily: '"Gothic A1", -apple-system, BlinkMacSystemFont, "Segoe UI", "Apple SD Gothic Neo", "Malgun Gothic", Roboto, sans-serif'
    fontSize: ".9375rem"
    fontWeight: 700
    lineHeight: 1.35
rounded:
  control: "10px"
  panel: "14px"
  filter-tag: "5px"
  answer-badge: ".35rem"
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
    backgroundColor: "{colors.accent-soft}"
    textColor: "{colors.accent}"
    typography: "{typography.navigation}"
    rounded: "{rounded.control}"
    padding: ".65rem 1rem"
  answer-badge:
    backgroundColor: "{colors.accent-soft}"
    textColor: "{colors.accent}"
    rounded: "{rounded.answer-badge}"
    padding: ".15rem .5rem"
  panel:
    backgroundColor: "{colors.card}"
    textColor: "{colors.text}"
    rounded: "{rounded.panel}"
    padding: "1.5rem"
  message-success:
    backgroundColor: "{colors.success-soft}"
    textColor: "{colors.success}"
    rounded: "{rounded.control}"
    padding: ".8rem 1rem"
---

# Design System: AICHIVE

## Overview

**Creative North Star: "읽기 쉬운 학교 아카이브"**

기존 학교 레드와 자체 호스팅 Gothic A1을 유지한 읽기 중심의 B 방향이다. 밝은 중성 바탕, 진한 한국어 본문, 작은 역할별 색 표시로 공지·Q&A·계정·관리 화면을 연결한다. 새로운 시각 정체성을 제안하는 문서가 아니라 구현된 공통 어휘를 기록한다.

내용과 다음 동작이 먼저 읽히도록 제목, 검색, 본문과 보조 정보를 구분한다. 운영 화면도 같은 컨트롤을 사용하며 상태·권한·처리 결과를 문장으로 설명한다.

**Key Characteristics:**

- 긴 한국어 제목과 본문을 줄바꿈해 읽는 화면.
- 학교 레드의 행동 버튼과 조용한 중성 패널.
- 네이티브 입력·선택·펼침 요소와 명시적인 현재 위치.
- 공지·Q&A의 공통 너비와 계정 양식의 좁은 읽기 폭.

근거는 `src/app/globals.css`, `route-nav.module.css`, `notices/notices.module.css`, `qna/qna.module.css`, `(auth)/form.module.css` 및 관련 TSX다. 방향의 승인·확장 예외는 `.impeccable/surfaces/src-app-notices.md`에 있다.

## Colors

학교 레드가 행동과 현재 위치를 표시하고, 차분한 회색 계열이 읽기 면과 정보 위계를 만든다. 정확한 값은 frontmatter가 기준이다.

### Primary

- **학교 레드 행동색 — action / action-hover:** 주요 제출·저장·원문 동작과 그 hover. 글자는 on-action을 사용한다.
- **학교 레드 강조색 — accent / accent-soft / accent-hover:** 링크, 현재 탐색 위치, 배지, 포커스와 오류 안내. 강조색을 넓게 채우는 대신 연한 면과 짝지어 쓴다.

### Neutral

- **읽기 바탕 — bg / card / surface-subtle:** 페이지, 콘텐츠 패널, 펼친 필터·hover 면.
- **본문과 보조 정보 — text / muted:** 제목·본문과 날짜·설명.
- **구분선과 입력 경계 — line / control-border:** 콘텐츠 경계와 조작 가능한 필드의 경계를 구분한다.

성공·채택은 success / success-soft, 주의·고정 공지는 warning / warning-soft, 정보 안내는 info / info-soft를 사용한다. 색과 함께 상태 문구를 표시한다. 현재 오류 안내는 별도 오류 팔레트 대신 accent-soft와 accent-hover를 쓴다.

`prefers-color-scheme: dark`에서는 해당 이름의 `-dark` 값으로 읽기 면·문자·강조·의미색을 교체한다. CSS의 action / action-hover / on-action은 그대로 유지된다. CSS의 `--new`는 success와 같은 값이며 Q&A의 “내가 작성함”에도 사용된다.

**The Action and Accent Rule.** 채운 행동 버튼은 action, 링크·선택·포커스는 accent를 사용한다. 밝은 모드에서 값이 같아도 두 역할을 합치지 않는다.

## Typography

**Display Font:** 별도 디스플레이 서체 없음.  
**Body Font:** 자체 호스팅 Gothic A1, 시스템 산세리프 대체 서체.

한국어·라틴 문자는 같은 비례 서체로 읽힌다. 실제 로드하는 굵기는 보통과 굵게(400 / 700)다. 큰 장식 문구보다 페이지 제목·콘텐츠 제목·본문·라벨의 위계로 구분한다.

### Hierarchy

- **Headline / headline-notices:** Q&A·계정과 공지의 페이지 제목. 공지는 조금 좁은 행간을 쓴다. 모바일 제목 크기는 (1.5rem)로 줄어든다.
- **Title / notice-title:** Q&A 소제목과 공지 목록 제목. 공지 목록 제목은 본문 크기에서 굵기와 행간으로 구분한다.
- **Body / body-reading:** 일반 본문과 Q&A 장문. Q&A 장문은 (72ch)까지, 상세 제목은 (38ch)까지 읽기 폭을 제한한다.
- **Label / meta-notices / navigation:** 필드 이름, 공지 메타정보, 공통 탐색. Q&A 메타정보는 별도 작은 크기(.85rem)를 사용한다.

**The Korean Reading Rule.** 한국어는 `word-break: keep-all`을 기본으로 하되 긴 단어·URL은 `overflow-wrap: anywhere`로 감싼다. 긴 제목을 한 줄 말줄임으로 바꾸지 않는다.

## Layout

헤더와 공지·Q&A 콘텐츠는 같은 최대 너비(1120px)에 가운데 정렬된다. 기본 내부 여백은 좌우·상단(1.5rem), 하단(4rem)이다. 계정 양식은 더 좁게(36rem), 넓은 계정·제재 화면은 (54rem)를 사용한다.

단일 열 읽기 흐름에 필요한 곳만 두 열 그리드를 둔다. 공지 검색은 늘어나는 입력과 검색 버튼을 한 행에 배치한다. 공지 행은 제목·메타정보 옆에 원문 링크를 두고, 작은 화면에서는 제목을 전체 폭으로 펼친다.

공지의 작은 화면 전환점은 (650px), 공통 탐색·Q&A·계정은 (600px)다. 모바일 좌우 여백은 (1rem), 주요 패널 내부는 대체로 (1rem)로 줄며 공지 패널은 (1.1rem)이다. Q&A 검색과 두 열 정보는 한 열로 바뀌고 탐색은 줄바꿈한다. 미세 여백은 기능별로 남아 있으며 spacing은 반복되는 기준 단계만 기록한다.

## Elevation & Depth

현재 화면에는 그림자나 떠오르는 hover 효과가 없다. 바탕과 패널의 명도 차이, 얇은 경계선(1px), 내부 여백으로 영역을 구분한다. 키보드 포커스는 강조색 외곽선(2px)과 간격(3px)으로 표시한다.

**The Flat Surface Rule.** 영역 구분은 면과 경계선으로 유지한다. 그림자를 기존 공통 패널의 기본 스타일로 추가하지 않는다.

동작 상태의 색 전환은 (0.16s ease-out)이며 `prefers-reduced-motion: no-preference`에서만 적용한다.

## Shapes

입력·버튼·현재 탐색은 control, 콘텐츠 패널은 panel 둥글기를 쓴다. 작은 필터 값·고정 표시는 filter-tag, 답변 종류는 answer-badge를 쓴다. 기본 윤곽은 직사각형이며, 구분선은 얇고 중성적이다.

## Components

### Buttons

주요 동작은 채운 레드, 보조 동작은 흰색 또는 어두운 card 면과 control-border 경계선이다. 기본 최소 높이는 (44px), 공지 검색 입력·버튼은 (48px)다. frontmatter의 버튼 패딩은 Q&A 기준이며 공지는 (.65rem 1.1rem), 계정은 (.8rem 1rem)로 구현되어 있다.

주요 버튼 hover는 action-hover를 쓴다. 보조 버튼은 `data-variant="secondary"`로 지정한다. 로그아웃·구독 해제·채택 취소 등 보조 동작의 위계를 유지한다. 비활성 버튼은 불투명도(.6)와 대기 커서를 사용한다. 위험 동작의 현재 색은 주요 버튼과 같으며, 결과와 사유는 문구로 설명한다.

### Inputs / Fields

라벨을 필드 위에 놓고 card 면, control-border 경계와 control 둥글기를 쓴다. placeholder는 라벨을 대신하지 않는다. checkbox·radio·hidden을 제외한 기본 입력의 최소 높이는 (44px)다. textarea는 세로로 조절할 수 있다. 브라우저의 네이티브 select·검증·포커스 동작을 유지한다.

### Navigation

공통 헤더는 공지·Q&A·내 계정의 세 목적지를 둔다. 기본은 muted, hover는 text와 surface-subtle, `aria-current="page"`는 accent와 accent-soft다. 링크의 최소 높이는 (44px)다. 섹션 탐색은 아래 구분선과 더 작은 라벨로 구분하며 모바일에서 줄바꿈한다.

### Cards / Containers

공지·질문·답변·관리 목록은 card 면과 line 경계, panel 둥글기를 공유한다. 공지 목록은 한 컨테이너 안의 행을 경계선으로 나눈다. 질문·답변은 각각의 패널로 읽힌다. 답변 종류 배지는 accent-soft 면의 작은 정적 라벨이며 필터 버튼을 뜻하지 않는다.

### Disclosures / Filters

`details / summary`를 사용해 필터·갱신 상태·정보 평가·수정 이력과 신고를 펼친다. 공지 필터가 적용되면 처음부터 열리고, 접어도 summary에 적용된 출처·분류 값이 남는다. 검색·필터는 기존 GET 양식과 페이지 이동 조건을 유지한다.

Q&A 정보 평가의 요약은 실제 참여 가능 상태에 맞춰 “결과 확인” 또는 “결과 확인·평가하기”를 표시한다. 정적 집계와 조작 버튼을 혼동하지 않는다. 선택된 도움 평가는 action 면, 선택된 정보 평가는 accent-soft 면과 accent 경계로 표시한다.

### Feedback

성공·정보 안내는 의미색의 연한 면과 진한 글자를 짝지으며 상태 문장을 함께 둔다. 갱신 지연은 warning-soft 면으로 표시한다. 결과·현재 상태·가능한 다음 동작을 구체적인 한국어로 설명한다.

## Do's and Don'ts

### Do:

- **Do** 학교 레드와 Gothic A1을 유지하고 action과 accent의 역할을 구분한다.
- **Do** 제목·검색·본문을 먼저 읽히게 하고 긴 한국어 제목을 자연스럽게 줄바꿈한다.
- **Do** 네이티브 컨트롤, 보이는 라벨, 키보드 포커스와 현재 탐색 위치를 유지한다.
- **Do** 상태와 권한을 문장으로 설명하고 실제 가능한 동작에 맞춰 표시한다.

### Don't:

- **Don't** 보조 동작을 주요 저장·제출과 같은 채운 버튼으로 올리지 않는다.
- **Don't** 색만으로 선택·성공·주의 상태를 전달하지 않는다.
- **Don't** 현재 화면의 수치·기능을 넘어서는 장식용 지표나 새 시각 정체성을 추가하지 않는다.
- **Don't** 공지 경로가 더 이상 import하지 않는 terminal 스타일을 현재 공통 시스템으로 확대하지 않는다.

