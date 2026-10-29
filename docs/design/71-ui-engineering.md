# AICHIVE UI 설계·적용 분석 — 2026-10-29

관련 작업: [#71](../../harness/tasks/71-readable-ui.md), [검토 PR #72](https://github.com/lgm645/aichive/pull/72). 이 문서는 두 디자인 스킬의 기능을 검토하고 실제 채택·제외한 이유를 기록한다. 현재 시각 검증 상태는 [증거](../../harness/evidence/71-readable-ui.md)가 우선한다.

## 결론과 적용 범위

공지 검색·읽기, 질문·답변, 계정과 운영 화면에는 **차콜 중심, 글자와 구분선 중심, 한국어 UI 글꼴 하나**가 적합하다. 이는 디자인 판단이며 실제 사용자 실험 결과는 아니다. 앞선 B안의 검색 우선 구성은 유지하고, 반복되는 둥근 패널·분홍 선택 배경·큰 색면을 걷어낸다. 이름·기능·저장·권한 규칙은 유지한다. 기존 A안은 별도 후보로 보존한다.

현재 코드의 14px 패널과 10px 컨트롤, 분홍 선택면은 일관성을 주지만 모든 정보가 비슷한 블록으로 읽히게 한다. Q&A의 질문→답변→평가→작성 기능이 독립 카드처럼 반복되어 읽는 흐름도 자주 끊긴다. 단순히 회색이나 파스텔을 더 연하게 만드는 방식은 구조를 바꾸지 못한다.

## 두 스킬의 역할과 기능

둘 다 설치만으로 화면을 고치는 테마가 아니다. 스킬은 에이전트가 따라야 할 작업 지침과 검색/검사 도구를 제공한다. 슬래시 명령에 대응하는 문서를 읽고 그 방법을 적용하는 것과 독립 CLI를 실제 실행하는 것을 구분한다.

### Impeccable 4.8.0

| 기능군 | 기능 | AICHIVE 적용 및 시점 |
|---|---|---|
| 맥락·설계 | context / init / shape | 제품·사용자·권한·비목표와 대상 화면의 방향을 먼저 고정. 기존 PRODUCT.md/작업 계약/표면 브리프 사용 |
| 정리 | distill | 이번 수정의 중심. 목록·폼을 장식 카드로 감싸지 않고 제목·간격·구분선으로 그룹화 |
| 강도 조절 | quieter / bolder | 소음은 줄이되 본문 대비는 낮추지 않음. 색을 더 연하게 만드는 처방과 장식적 과장은 제외 |
| 읽기 | typeset / layout | 글자 역할·행간·읽기 폭·한국어 줄바꿈을 설계. 기능을 하나의 글꼴·고정 rem 역할 체계로 표현 |
| 의미·상태 | clarify / harden / adapt | 회원 상태·작성자 동작·긴 문자열·좁은 화면·fallback·오류를 구분. 기존 서버 판단은 변경하지 않음 |
| 색상 | colorize | 행동/선택은 차콜, 오류·주의·성공은 의미색+문장. 대표색을 모든 면에 흩뿌리지 않음 |
| 기술 검사 | detect / audit | detect는 코드에서 정해진 패턴을 찾는 검사. 전체 UX·미감·한국어 문장·라이브 권한의 정답을 보증하지 않음. 렌더 대비/넘침/키보드는 별도 증거 필요 |
| 디자인 판단 | critique / finish review | formal critique는 독립 평가·질문·저장까지 갖춘 별도 절차. 모든 지침을 읽었다고 formal critique 실행으로 기록하지 않음. 구현 후 fresh finish review는 별도 진행 |
| 마감·기록 | polish / extract / document | 실제 구현에서 토큰을 추출하고 DESIGN.md/sidecar를 갱신. 시각 확인 전 ‘최종 통과’로 쓰지 않음 |
| 변형 탐색 | live / generate / new-work | 사용자 지정이 열린 경우 비교에 유용. 이번에는 사용자가 카드 축소·읽기·폰트 후보를 지정했으므로 제품 흐름을 다시 추첨하지 않음 |
| 동작·에셋 | animate / delight / overdrive | 별도 필요가 있을 때 사용. 공지 읽기를 지연시키는 입장 효과·GSAP·장식 이미지는 도입하지 않음 |
| 관리 기능 | hooks / doctor | 편집 시 검사와 도구 문서 관리용. 사용자 UI 기능이 아니며 임의 설치·설정 변경을 하지 않음 |

반(反)슬롭 지침은 단일한 ‘AI 티 제거’ 필터가 아니다. 불필요한 카드, 중첩 카드, 맥락 없는 색·아이콘·그림자를 줄이고 제품의 정보 구조가 형태를 결정하게 하는 기준이다. 작은 곡률 자체가 잘못은 아니다. 입력·버튼의 조작 경계에는 4px을 쓰고, 문서·목록에는 둥근 외곽을 없앴다. 사용자에게 지정된 절제된 형태가 일반적인 카드 반경 권고보다 우선한다.

### UI UX Pro Max — 검토 소스 28b3b8d

| 기능 | 활용 가치 | 이번 사용/판단 |
|---|---|---|
| `--design-system` | 제품·스타일·색상·타입·패턴을 모아 초기 후보 생성 | `student information archive`, variance 2 / motion 1 / density 7 실행. Minimalism/Swiss의 글자·격자·중립색 원칙만 채택 |
| `--domain style` | 필요한 시각 문법 검색 | `minimal monochrome` 검색. 비필수 장식·그림자 없는 정렬을 채택 |
| `--domain ux` | 상황별 접근성·입력·탐색 지침 | `text reflow`, 기존 폼 오류/뒤로가기 지침 검토. 고정 높이로 텍스트를 자르지 않는 원칙 적용 |
| `--domain color`, typography | 색상·서체 후보의 근거 수집 | 기본 추천은 특정 제품 맥락의 후보일 뿐. 사용자 한글 폰트 목록과 실제 글리프·전송량이 일반 영문 조합보다 우선 |
| `--stack nextjs` | 현재 기술에 맞는 구현 지침 | `text wrapping`은 검색 결과 없음. 한 번 좁혀 `font` 검색 후 next/font/local 지침 채택. 다른 버전의 가이드를 무차별 혼합하지 않음 |
| variance/motion/density | 추천의 변화 폭·동작·정보 밀도 조절 | ‘density 7’을 특정 화면의 정답으로 간주하지 않음. 숫자는 데이터베이스 추천 조건이며 UX 점수가 아님 |
| `--persist`, 페이지 overrides | 다음 작업에서도 같은 결정을 사용 | 저장하면 별도 MASTER가 생김. 기존 DESIGN.md와 경쟁하는 두 원본을 만들지 않고, 검토 결과를 이 문서에 합성해 DESIGN.md에 반영 |
| icons / charts / gsap / 기타 플랫폼 | 해당 기능을 만드는 경우 유용 | 기존 SVG와 네이티브 컨트롤 유지. 차트·아이콘 팩·애니메이션 라이브러리·프레임워크 교체는 불필요 |

**생성 결과를 그대로 적용하지 않은 이유:** 실제 출력에는 Hero + Features + CTA, 파란색/주황색 CTA, Outfit/Work Sans, Scroll Reveal이 포함됐다. 공지 아카이브를 홍보 랜딩처럼 만들고 사용자 한글 폰트 요구를 놓치므로 제외했다. 도구를 많이 호출하는 것보다 맞지 않는 추천을 배제하는 판단이 중요하다.

## 글꼴 후보 평가

| 후보 | 공식 설명·실무 조건 | 판단 |
|---|---|---|
| SUIT | UI 본문용으로 설계, 가변 100–900, OFL. 검토한 2.0.5 WOFF2는 624,536 bytes | 현재 적용 후보. 400/500/600/700으로 글자 역할을 명확히 구분. 최종 시각 선택은 렌더 검토 필요 |
| Pretendard | 크로스 플랫폼 system-ui 대체, 가변·다이나믹 서브셋, OFL | 강한 대안. full variable 1.3.9는 2,057,688 bytes. 동적 서브셋을 쓰면 다른 전송 특성을 가짐; 두 full 파일 크기를 일반적 우열로 과장하지 않음 |
| 에스코어 드림 | 공식적으로 꽉 찬 직사각형 구조의 **제목용** 글꼴 | 서비스 전체 본문보다 제한된 제목·브랜드 역할에 검토. 이번에는 한 글꼴 체계가 유리해 보류 |
| Noto Sans KR | 한글·한자 등 다국어 체계를 가진 Noto 계열 | 문자 범위가 중요한 경우 강점. 패밀리·subset·굵기 선택까지 함께 설계할 후보로 보존 |
| Spoqa Han Sans / Neo | Neo가 굵기·통일성·숫자·행간을 개선, OFL | 원본보다 Neo를 우선 비교하는 것이 합리적. 숫자 중심 서비스의 특성이 있으나 여기서는 본문/제목 통일이 우선 |
| Apple SD Gothic Neo | Apple 환경의 시스템 글꼴 목록에 포함 | 설치된 장치의 fallback으로 사용. Windows/Android에서 같은 모양을 보장하지 않으므로 단독 대표 글꼴로 쓰거나 OS 파일을 복사해 배포하지 않음 |

실제 파일 메타데이터도 검사했다. SUIT 파일에는 매핑 2,934개/한글 음절 2,668개, 비교한 Pretendard full 파일에는 매핑 14,336개/한글 음절 11,172개가 있었다. 흔치 않은 문자·한자는 시스템 fallback에 의존할 수 있으므로 글리프 수를 가독성 점수로 사용하지 않는다. 일반 공지 예문 `장학금 신청·서류(2026) AI Q&A`는 두 파일에 모두 있었다. 전체 언어·사용자 닉네임 범위를 한 파일이 완전히 지원한다고 주장하지 않는다.

SUIT는 공식 v2.0.5 commit을 고정하고 원본 바이너리를 검증했다. [에셋 출처·해시·라이선스](../../src/app/fonts/README.md)를 함께 기록했다. 빌드·실행에서 폰트 CDN을 요청하지 않으며 `next/font/local`과 swap/fallback을 사용한다. CLS가 0이라는 측정 주장은 하지 않는다.

2026-10-29 실제 브라우저에서 같은320px·16px 기준의 SUIT/Pretendard Q&A를 비교했다. 두 폰트 모두 제목·본문·숫자·기호가 읽혔고 가로 넘침이 없었다. SUIT의 현재 제목/본문 위계를 유지하기로 했다. 취향이나 탐색 속도에서 우월하다는 사용자 시험 결과는 아니다. 실제 Next 빌드의 생성된 `suit` family, 폰트 로딩 완료와 자체 호스팅 WOFF2 요청도 별도로 확인했다. [최신 렌더 증거](../../.impeccable/review/refinement/README.md)에 비교 화면과 범위가 있다.

## 한국어 줄바꿈: 팁의 적용 범위

어절 단위 줄바꿈은 한국어 UI에서 유용하다. 다만 한국어가 언제나 어절로만 줄바꿈해야 한다는 절대 규칙은 아니다. W3C는 한국어의 음절 단위와 어절 단위 방식을 모두 설명한다. 작은 화면·긴 어절·URL을 함께 고려한다.

```css
body {
  word-break: keep-all;   /* 보통 한국어 어절 안에서 무작정 자르지 않기 */
  overflow-wrap: anywhere; /* 맞는 분할점이 없을 때만 긴 문자열을 분할 */
}
:where(h1, h2, h3) { text-wrap: balance; }
:where(p, li, dd) { text-wrap: pretty; }
:where(input, textarea, [contenteditable="true"]) { text-wrap: wrap; }
.body { white-space: pre-wrap; } /* 이용자가 입력한 개행·공백 보존 */
```

- `keep-all`만 두면 긴 영문·URL·띄어쓰기 없는 제목이 넘칠 수 있다. `anywhere`는 정상 어절 분할 기회가 없을 때의 안전장치다. `break-all`을 전체 본문에 적용하지 않는다.
- `balance`는 짧은 제목의 줄 길이를 고르게 하는 보조 기능이다. 공지 제목을 원하는 특정 단어에서 반드시 나눠 주는 기능이 아니다.
- `pretty`는 문단의 어색한 끝줄을 줄이려는 보조 기능이다. 브라우저의 구현·지원이 다를 수 있으므로 기본 줄바꿈만으로도 읽혀야 한다.
- 편집 중인 input/textarea는 안정적인 일반 줄바꿈을 유지한다. 입력 도중 줄 전체가 재배치되는 처리를 피한다.
- 제목은 normal wrapping, 사용자 Q&A 본문은 pre-wrap을 유지한다. 의도적 줄바꿈을 CSS 간소화 때문에 없애지 않는다.
- 제목 폭을 더 쓰고 남는 공간을 정리하는 작업이 선행돼야 한다. 긴 제목을 무조건 1줄 생략하거나 수동 `<br>`로 고정하지 않는다.

## 디자인공학 관점의 적용

| 관점 | 문제와 결정 | 확인 방법 |
|---|---|---|
| 지각적 그룹화 | 비슷한 둥근 상자가 읽기 위계를 평탄하게 만듦. 제목·본문·메타를 근접 배치하고 행/섹션 구분선을 사용 | 공지/Q&A/프로필/관리 화면 비교 |
| 인지 부하 | 부가 수집 정보가 주 작업을 밀어냄. 검색을 먼저, 상세와 평가는 필요할 때 펼침 | 첫 검색 위치, 펼침 상태와 적용 필터 표시 |
| 시각적 위계 | 모든 버튼이 대표색이면 중요도가 같아짐. 기본 행동은 채움, 보조 행동은 outline/링크, 선택된 탐색은 밑줄+굵기 | 저장/로그아웃, 질문자 채택/일반 동작 |
| 조작 용이성 | 작은 글자와 작은 터치 면적은 서로 다른 문제. 보조 글자는 읽을 크기로, 주요 컨트롤은 44px 이상으로 유지 | computed bounds와 키보드 focus |
| 읽기 | 폰트 이름만 바꿔서는 해결 안 됨. 본문 16px·행간 1.65, 긴 Q&A 1.85·최대 70ch, 제목/메타 역할 분리 | 실제 한글·영문·숫자·기호·200% 확대 |
| 의미와 오류 | 차콜 전환으로 성공/주의/오류 의미를 없애면 안 됨. 색+문구, 정보·성공은 status, 오류는 alert 유지 | 각 상태의 문자열·DOM 역할·명암비 |
| 일관성과 관습 | 조작은 네이티브 검색·select·details·POST/GET 그대로. 모양을 위해 기능이나 권한을 새로 만들지 않음 | 기존 회귀 테스트 + 합성 화면 |
| 엔지니어링 | 공통 토큰과 실제 정적 폰트 에셋으로 재현. 패키지 업그레이드·백엔드 정책 수정 없이 적용 | 타입/테스트/빌드, 에셋 해시 |

## 검증 범위와 현재 한계

수정 전 화면의 캡처는 역사적 기준으로 보존한다. 브라우저 연결이 복구되어 변경분을320/390/1440px과 기본1280px 뷰포트에서 새로 캡처했다. 글자200%(root32px), 사용자 간격 override, 긴 URL·무공백 한글, fallback, light/dark, 질문자·답변자·비회원·관리 역할을 확인했다. 최종 로딩 후 측정한 화면의 scrollWidth와 clientWidth가 같았다. 글자200%는 브라우저 자체200% 확대와 구분한다.

이 과정에서 확대 시 본문 바로가기 링크가 새어 보이는 문제와 Q&A 정렬 상자의 최소 폭 문제를 발견해 수정했다. 자기 높이만큼 링크를 숨기고, 정렬 label/select의 축소를 허용한 뒤 재캡처했다. 키보드 검색·필터 유지·빈 결과 초기화·평가 펼치기·본문으로 이동한 다음의 탭 순서를 확인했다.

로컬 합성 preview는 실제 TSX/CSS를 사용하지만 로그인·DB·POST는 수행하지 않으며 React hook은 초기 상태만 렌더링한다. 역할별 화면 검증을 실제 인증·권한 검증이나 저장 검증으로 확대 해석하지 않는다. 실제 Next 빌드는 별도로 폰트 전달만 확인했다. 독립 finish 판정과 최종 CI의 현재 결과는 [작업 증거](../../harness/evidence/71-readable-ui.md)를 따른다.

사용자 시험을 수행하지 않았으므로 탐색 시간·오류율·취향 만족도 개선을 수치로 주장하지 않는다. 실제 계정의 저장·관리자 승인과 배포는 별도 단계다.

## 서비스 반영 전 보안 패치 제안 —2026-10-29

UI 적용·기존 서비스 배포는 사용자가 승인했다. PR72의 최종 de361f3 CI는 통과했고 main과 충돌도 없다. 다만 앞서 릴리스 전 별도 작업으로 남긴 취약 의존성이 현재 재검사에서도 남아 있다. 보안 규칙은 High/Critical의 분류와 명시적 예외 관리를 요구하고, UI 계약은 의존성 변경을 제외한다. 따라서 배포를 다시 허락받는 것이 아니라 아래 추가 작업 범위를 확인한다.

| 현재 | 제안 | 변경·검증 범위 |
|---|---|---|
| Next16.3.8 | Next16.4.3로 고정 | package/lockfile, 전체 품질 검사, 실제 Next 글꼴·페이지 렌더, Q&A after(callback) 응답 종료 경계 회귀 |
| cheerio1.2.0의 undici7.29.1 | 허용 범위 내7.30.1 | 우선 lockfile만 갱신; 불필요한 override/collector 코드 변경 없이 오프라인 adapter 회귀와 audit |

Next 경고는 SVG 이미지 최적화 RCE, Server Actions DoS, use-cache typed-array RCE다. 공식 수정 시작은16.4.1이며, 현재 audit가 제안하는 동일 메이저 수정본16.4.3을 사용한다. 소스에는 해당 opt-in 사용이 발견되지 않았지만, 이를 근거로 자동으로 배포 예외를 만들지 않는다. undici는 과도한 Content-Encoding/redirect/TLS 등의 High와 기타 Moderate 경고를 포함하며7.30.1이 수정 범위다. 실제 공격·호스팅 설정 우회·외부 scraping은 하지 않는다.

사용자가2026-10-29 보안 패치·재검증·UI와 함께 반영을 승인했다. 기존#71 계약을 명시적으로 확장해 package/lockfile과 격리 회귀만 허용했다. Next16.4.3/undici7.30.1과 매칭 Next 전용 바이너리 외에는 버전을 바꾸지 않았고, 전체/운영 의존성 audit 모두0건이다. 실제 Q&A 핸들러를 사용하는 최적화 Next16.4.3 격리 서버에서 응답 종료 네 경우가 통과했다. DB·권한·credentials·notice_all은 건드리지 않는다. 이전 버전의 provider/CDN 증거를 새 버전의 재실행으로 바꾸어 적지 않는다. 이후 전체 검사·정확한 head CI → UI와 보안 패치 병합 → 기존 Vercel 배포 성공 → 공개 alias의 제목·검색·모바일·폰트 확인 순서다.

자료: [Next 이미지 최적화 경고](https://github.com/advisories/GHSA-2464-fhr4-w9xw), [Server Actions 경고](https://github.com/advisories/GHSA-p3m5-59mp-jv5r), [use-cache 경고](https://github.com/advisories/GHSA-673q-mjm6-r5xr), [undici Content-Encoding 경고](https://github.com/advisories/GHSA-xjj6-f33q-929c), [TLS 경고](https://github.com/advisories/GHSA-2m5v-pch6-74hx).

## 참고한 1차 자료

- [Impeccable 공식 저장소](https://github.com/pbakaus/impeccable), 로컬 4.8.0의 distill/typeset/colorize/operate/craft-floor/new-work.
- [UI UX Pro Max 공식 저장소](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill), 검토한 소스 commit의 search.py와 UX/style/nextjs 데이터.
- [SUIT](https://github.com/sun-typeface/SUIT), [Pretendard](https://github.com/orioncactus/pretendard), [에스코어 드림](https://s-core.co.kr/company/font/), [Noto 사용 안내](https://notofonts.github.io/noto-docs/website/use/), [Spoqa Han Sans Neo](https://spoqa.github.io/spoqa-han-sans/), [Apple 시스템 글꼴](https://developer.apple.com/fonts/system-fonts/).
- [W3C 한국어 레이아웃](https://www.w3.org/TR/klreq/), [CSS Text 3 keep-all](https://www.w3.org/TR/css-text-3/#word-break-property), [MDN text-wrap](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/text-wrap), [MDN overflow-wrap](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/overflow-wrap), [Next.js local fonts](https://nextjs.org/docs/app/api-reference/components/font#local-fonts).
