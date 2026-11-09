# AICHIVE에 적용한 Impeccable

## 분석 기준과 기존 작업

공식 저장소 [pbakaus/impeccable](https://github.com/pbakaus/impeccable/tree/924bbd194d02e5e15a227e75b5901fb0d7a4ecad)를 2026-11-09에 읽었다. 분석 커밋은 `924bbd194d02e5e15a227e75b5901fb0d7a4ecad`, upstream package 버전은 4.8.1이다. 실행에 사용한 기존 프로젝트 설치 스킬은 4.8.0이다. 설치·업데이트나 hooks 변경은 하지 않았다. 이 기록은 모든 upstream 코드를 실행·검증했다는 뜻이 아니다.

[Task #119](../../harness/tasks/119-impeccable-journeys.md)는 #118을 기반으로 하는 후속 개선이다. 앞선 [41개 화면 검토](../exec-plans/117-uiux-review.md)의 글자 크기, 모바일 메뉴, 초안 보존과 계정 화면 정리는 그대로 이어받았다. PRODUCT.md와 DESIGN.md의 SUIT·흰색·먹색·학교 빨강을 유지한다. AICHIVE 화면 대부분은 **Operate**, 질문·답변과 이력 본문은 **Read**로 판단했다. 마케팅용 표현이나 새 시각 세계를 만드는 작업으로 취급하지 않았다.

## 실제 구성과 기능

- [SKILL.md](https://github.com/pbakaus/impeccable/blob/924bbd194d02e5e15a227e75b5901fb0d7a4ecad/.agents/skills/impeccable/SKILL.md)는 하나의 진입점에서 대상·모드·명령별 reference를 선택한다. 명령은 AICHIVE 기능을 추가하는 플러그인이 아니라 설계·검토·수정을 수행하는 작업 지침이다.
- [명령 메타데이터](https://github.com/pbakaus/impeccable/blob/924bbd194d02e5e15a227e75b5901fb0d7a4ecad/.agents/skills/impeccable/scripts/command-metadata.json)는 대상과 의도를 설명한다. `init`의 PRODUCT.md는 제품 사실, `document`의 DESIGN.md는 기존 시각 규칙을 보존하는 데 쓰인다. 이미 있는 문서를 초기화하거나 새 스타일로 덮지 않았다.
- [CLI 진입점](https://github.com/pbakaus/impeccable/blob/924bbd194d02e5e15a227e75b5901fb0d7a4ecad/cli/bin/cli.js)은 플랫폼별 독립 실행 바이너리를 찾고, 캐시·다운로드 검증을 처리한다. 실제 엔진은 Rust workspace의 context/detect/core/html/live 등으로 나뉜다. AICHIVE 런타임에 이 코드를 의존성으로 추가할 이유는 없다.
- [규칙 목록 구현](https://github.com/pbakaus/impeccable/blob/924bbd194d02e5e15a227e75b5901fb0d7a4ecad/crates/detect/src/list_rules.rs)과 [검사 구현](https://github.com/pbakaus/impeccable/blob/924bbd194d02e5e15a227e75b5901fb0d7a4ecad/crates/core/src/checks/rules.rs)을 확인했다. 공식 README는 62개 결정적 규칙을 설명한다. TSX 소스 검사와 실제 렌더의 글자 크기·대비 검사는 다르므로, 소스 검사 결과 `[]`를 전체 접근성 적합성으로 해석하지 않는다.
- live/generate는 로컬 개발 페이지의 변형을 비교·적용한다. 운영 페이지에 주입하지 않았다. [README의 live 설명](https://github.com/pbakaus/impeccable/blob/924bbd194d02e5e15a227e75b5901fb0d7a4ecad/README.md)은 연결된 채팅이 없을 때 별도 CLI 실행 경로도 명시한다. 이 작업에서는 기존 도구와 코드 수정만 사용했다.
- 배포물에는 documenter, finish reviewer, asset producer, manual edit applier 역할이 있다. 이번 기존 화면 개선에는 새 이미지 생산이 필요하지 않다. 최종 검토는 구현 대화를 물려주지 않는 독립 검토로 수행하며, 결과와 한계는 증거 기록에 남긴다.

## 24개 명령의 적용 판단

아래는 사용할 수 있는 기능의 전체 분류다. 모든 명령을 기계적으로 실행하는 것은 사용성 개선의 근거가 되지 않는다.

| 명령 | 기능 | AICHIVE 적용 판단 |
|---|---|---|
| critique | 사용 흐름·위계·인지 부담 검토 | 화면별 문제를 판단하는 참고. 이번 작업을 별도 공식 critique 실행/점수표로 주장하지 않음 |
| audit | 접근성·테마·성능·반응형 기술 검사 | 소스, 실제 합성 렌더, 결정적 검사 결과를 분리 |
| clarify | 문구·라벨·오류의 의미 정리 | 로그인/메일 대기·실패, 최종 확인 동작 이름 개선 |
| harden | 오류·긴 콘텐츠·경계 조건 | 실패 시 입력 보존, 확인 취소, 빈 출처 검색 복구 |
| adapt | 화면 크기·입력 방식 대응 | 320/390/1280 CSS 화면, 확대 글자, 키보드 확인 |
| typeset | 서체·크기·읽기 위계 | 기존 SUIT와 16px 입력 기준 보존 |
| layout | 여백·정렬·위계 | 기존 평면 목록과 폼 정렬 보존; 불필요한 외곽 카드 추가 없음 |
| distill | 불필요한 선택·설명 축소 | 작업에 필요한 이름을 쓰고 장식성 요소를 늘리지 않음 |
| quieter | 과한 강조·시각 소음 완화 | 기존 절제된 캠퍼스 피드를 보존 |
| polish | 경로 전체의 최종 일관성 점검 | 상태·실패·확인·복귀 경로를 함께 검증 |
| onboard | 첫 사용·빈 상태의 다음 행동 | 출처 검색 실패 시 검색어 제거 경로, 가입 안내 연결 |
| optimize | 로딩·렌더링 성능 | 새 패키지·이미지·모션 없이 기존 경계 유지; 성능 개선 수치 주장 없음 |
| document | 기존 시각 체계 문서화 | DESIGN.md에 이번 공통 상태/확인 규칙 추가 |
| extract | 반복 요소를 공통화 | 기존 ResilientForm과 SVG 아이콘을 재사용 |
| init | 제품 사실 정리 | PRODUCT.md가 있으므로 재실행·인터뷰/초기화 불필요 |
| shape | 새 UX 구조 설계 | 기존 기능 유지 작업이므로 새 구조 설계 제외 |
| craft | 일반 새 작업의 과거 별칭 | 추가 기능이 있는 별도 명령으로 해석하지 않음 |
| bolder | 시각적 표현 강화 | 절제된 도구 화면에 일괄 적용하지 않음 |
| colorize | 색 활용 확대 | 승인된 세 기본색 제약 보존 |
| animate | 목적 있는 동작 전환 | 기존 reduced-motion 처리 보존; 장식 모션 추가 불필요 |
| delight | 순간적인 개성·즐거움 | 인증·심사·위험 조치보다 작업 명확성을 우선 |
| overdrive | 실험적인 시각 효과 | 공지·학사 도구의 읽기/조작 목적에 맞지 않아 제외 |
| live | 요소 선택 후 변형 비교 | 운영 주입 제외. 필요하면 추후 로컬 개발 화면에서만 사용 |
| generate | 지정 요소의 여러 변형 | 이번에는 승인된 기존 스타일을 유지하므로 불필요 |

기타 CLI 기능에는 context, detect, pin/unpin, hooks, doctor, critique 기록 등이 있다. 자동 hook 설치와 drift 복구는 이번 작업의 부수 효과로 수행하지 않았다. 설치된 context가 요청한 수동 detector는 변경 TSX에 한 번만 실행했다.

## 이번 변경과 확인할 행동

1. **실제 요청에 맞는 안내.** 공통 폼의 모든 처리를 저장이라고 부르던 문구를 중립적인 요청 처리로 바꿨다. 로그인과 확인 메일에는 전용 대기/실패 문구와 구분되는 폼 이름을 지정했다. 네이티브 form 속성으로 내부 문구 props가 유출되지 않게 한다.
2. **명확한 최종 확인.** 요청한 버튼 이름을 확인 화면에서도 사용한다. Escape와 돌아가기는 입력·원래 버튼 초점을 유지하며 취소한다. 확정 전 재검증, 서버 권한, 중복 제출 방지는 기존 계약을 따른다.
3. **읽을 수 있는 입력 오류.** 유효성 오류 제목과 처리 실패 제목을 구분했다. 이동한 오류 요약에 초점 테두리를 표시하고, 잘못된 입력은 오류 문구와 두께가 다른 경계를 함께 사용한다. 색만으로 오류를 전달하지 않는다.
4. **연속적인 계정 진입.** 공지 안내의 회원가입 링크에도 로그인과 같은 검증된 next를 전달한다. 기존 returnPath allowlist를 그대로 사용하며 외부·프로토콜 상대 주소는 안전한 기본 경로로 돌아간다. 지원하지 않는 쿼리를 새로 허용하지 않는다.
5. **비밀번호 표시 상태의 입력.** 자동 대문자·자동 교정·맞춤법 검사를 끈다. 320px에서 글자를 200%로 확대하면 표시 버튼이 다음 줄로 이동해 입력 공간을 확보한다. 자동완성과 기존 길이 규칙을 유지하고, 버튼 이름에는 다음 동작인 ‘비밀번호 표시’ 또는 ‘비밀번호 숨기기’를 표시한다. 비밀번호를 저장하지 않는다.
6. **가입 확인 메일을 다시 받는 흐름.** 로그인에서 재전송 양식을 바로 열며, 허용된 복귀 주소를 양식에도 전달한다. 기본 제출의 검증 오류 뒤에도 재전송 양식을 열어 둔다. 가입·재전송·비밀번호 재설정은 진행과 실패 문구를 각각 쓰고, 가입 메일 전송 실패는 두 제출 방식에 같은 조치를 안내한다. 공통 폼의 빈 상태 영역은 보조 기술이 감지할 수 있도록 유지한다.
6. **검색 복구와 외부 링크.** 출처 내 검색 결과가 없으면 같은 출처에서 검색어를 지울 수 있다. 페이지 크기는 보존하고 페이지는 초기화한다. 홈페이지는 기존 SVG와 새 탭 접근성 이름을 사용한다.

## 전체 41개 페이지 적용표

F = 공통 폼 대기/오류/확인/키보드 개선. R = 기존 읽기·탐색·권한 계약을 검토하고 유지. 같은 기반 변경이 적용된다는 뜻이며 모든 실제 운영 POST를 실행했다는 뜻은 아니다. 앞선 #118의 글자·메뉴·초안 개선은 각 행의 기반이다.

| 경로 | 이번 판단 |
|---|---|
| `/` | R: 전체 공지 리다이렉트·검색값 전달 유지 |
| `/login` | F + 작업별 진행/실패, 이름 있는 폼, 안전한 next·자동완성 유지 |
| `/signup` | F + 메일 요청 상태·폼 구분, 비밀번호 표시 입력 설정; 일반 메일·회원 인증 분리 유지 |
| `/forgot-password` | F + 메일 요청 상태·폼 이름; 기존 복구/재요청 규칙 유지 |
| `/account` | R: 프로필 리다이렉트 유지 |
| `/account/profile` | F: 닉네임/로그아웃; 공개 신원·권한 분리 유지 |
| `/account/reset-password` | F + 생성 비밀번호의 입력 설정; 복구 세션 계약 유지 |
| `/account/withdraw` | F: 원래 탈퇴 동작 이름·취소와 입력 보존; 보존 안내 유지 |
| `/account/notifications` | R: 알림 열기와 푸시 설정의 전용 상태 표시, 권한, 전달 데이터 유지 |
| `/account/admin` | R: 업무 목록·서버 capability·이력 경계 유지 |
| `/account/sanctions` | F: 이의제기·상태 확인; 공개 사유·정책 유지 |
| `/account/verification` | F: 신청·취소; 증빙 처리/기한/권한 유지 |
| `/account/verification/reviewer` | R: 불러온 범위의 검색·큐·권한 유지 |
| `/account/verification/reviewer/[id]` | F: 심사·취소 동작 이름/초점; 서버 freshness·증빙 보호 유지 |
| `/admin/account-sanctions` | F: 운영 요청; 큐·검색·권한 유지 |
| `/admin/account-sanctions/[id]` | F: 경고·제한·해제 확인; 사유·감사 이력 유지 |
| `/notices` | R + 비회원 로그인/가입의 검증된 동일 복귀 경로 |
| `/notices/all` | R + 가입 진입 맥락; 게시일/최초 확인일·원문·갱신 규칙 유지 |
| `/notices/detail/[id]` | R: 원문·출처·목록 복귀 계약 유지 |
| `/notices/sources` | R + 비회원 로그인과 가입의 복귀 경로 일치. 출처 필터와 구독 버튼의 전용 상태 표시 유지 |
| `/notices/sources/[id]` | F + 빈 검색 복구·페이지 크기 보존·기존 SVG 외부 링크 |
| `/notices/requests` | F + 비회원 로그인과 가입의 복귀 경로 일치. 요청 등록·취소와 참고 URL 처리 계약 유지 |
| `/notices/manage` | F: 관리 동작 확인·오류·취소; 출처·기본 구독·검토 범위 유지 |
| `/qna` | R: 전체 제목·분야·검색·답변 링크 유지 |
| `/qna/new` | R: 별도 작성기의 등록 상태·1시간 초안·첨부·권한 유지 |
| `/qna/my-posts` | R: 내 질문/답변 필터·목록 맥락 유지 |
| `/qna/[id]` | F가 사용되는 답변·평가·채택 요청; 별도 댓글/투표 계약 유지 |
| `/qna/[id]/edit` | F: 실패/확인; 첫 답변 잠금·초안 유지 |
| `/qna/[id]/delete` | F: 실제 삭제 동작 이름과 취소; 삭제 자격 유지 |
| `/qna/[id]/history` | R: 불변 이력·버전 구분 유지 |
| `/qna/[id]/answers/[answerId]` | F가 사용되는 조작; 상세·댓글·답변 권한 유지 |
| `/qna/[id]/answers/[answerId]/edit` | F: 수정·근거 오류/입력 보존; 버전 계약 유지 |
| `/qna/[id]/answers/[answerId]/comments` | R/F: 기존 댓글 UI와 ResilientForm 사용 지점; 독자적인 삭제 확인 정책 유지 |
| `/qna/[id]/answers/[answerId]/history` | R: 답변 수정 이력 유지 |
| `/qna/[id]/answers/[answerId]/revisions/[revisionId]` | R: 과거 본문·평가 스냅샷 유지 |
| `/qna/reports` | R: 내 신고 접수와 상태 읽기. 새 신고·보충은 별도 신고 양식에서 처리 |
| `/qna/reports/new` | F: 필수 오류·실패 보존; 신고 대상·사유 계약 유지 |
| `/qna/my-actions` | F: 재검토 요청; 기존 조치와 복귀 유지 |
| `/qna/moderation` | F: 큐 운영 요청; 필터·현재 불러온 범위 유지 |
| `/qna/moderation/[id]` | F: 실제 조치 이름/취소; 공개/내부 사유·freshness 유지 |
| `/timetable` | R: 자체 검색/담기/저장 상태·게스트 초안·로그인 복귀·개인정보 경계 유지 |

공통 폼을 사용하지 않는 별도 작성기/구독/시간표에 공통 개선이 적용됐다고 확대 주장하지 않는다. 이들은 기존 전용 pending/error 처리와 초안·상태 계약을 검토하고 보존했다. 후속 개선의 성공 여부는 [커밋별 증거](../../harness/evidence/119-impeccable-journeys.md)와 PR 최종 검토를 따른다.
