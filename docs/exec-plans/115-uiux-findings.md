# UI/UX finding implementation map

[Task contract](../../harness/tasks/115-uiux-journeys.md) · [Execution plan](115-uiux-journeys.md)

Every audit finding is mapped below. Implementation is not verification; exact evidence belongs to the evidence record. New data exposure, inferred deadlines and identity changes remain excluded.

| ID | Priority | Screen / intended improvement | State |
|---|---|---|---|
| F01 | P1 | 공통 폼: 실패해도 입력 내용을 보존 | Implemented, verification pending |
| F02 | P2 | 공통 폼: 오류를 해당 필드와 연결 | Planned |
| F03 | P2 | 공통 피드백: 제출 중 상태와 중복 방지를 통일 | Implemented, verification pending |
| F04 | P2 | 공통 상태: 페이지 전환·예외·404의 복구 경로 | Planned |
| F05 | P2 | 공통 탐색: 페이지 제목을 작업별로 구분 | Planned |
| F06 | P2 | 공통 피드백: 오류와 성공의 의미를 구분 | Implemented, verification pending |
| F07 | P2 | 공통 탐색: 상세·관리 화면의 위치와 복귀 맥락 | Planned |
| F08 | P2 | 네트워크: 오래 걸리는 요청의 종료·재시도 | Implemented, verification pending |
| A01 | P1 | 로그인: 로그인 실패 후 원래 목적지 유지 | Implemented, verification pending |
| A02 | P2 | 가입·계정 복구: 인증 화면 사이에서 작업 맥락 유지 | Implemented, verification pending |
| A03 | P2 | 메일 확인: 발송 이후 화면을 별도 단계로 정리 | Planned |
| A04 | P2 | 비밀번호 입력: 비밀번호 표시와 입력 도움 | Implemented, verification pending |
| A05 | P2 | 마이페이지 진입: 비로그인과 잘못된 계정 상태를 구분 | Planned |
| A06 | P2 | 닉네임·온보딩: 닫힌 닉네임 설정으로의 앵커 | Planned |
| A07 | P2 | 회원 탈퇴: 탈퇴 결과와 취소 경로를 구체화 | Planned |
| V01 | P2 | 회원 인증 파일: 선택 파일이 거부되는 이유 표시 | Implemented, verification pending |
| V02 | P2 | 회원 인증 상태: 현재 상태에서 다음 행동까지 연결 | Planned |
| V03 | P2 | 인증 후 복귀: 닉네임·인증 보완 뒤 원래 작업으로 복귀 | Planned |
| N01 | P2 | 전체·내 공지: 첫 공지가 나오는 위치를 앞당기기 | Planned |
| N02 | P2 | 공지 필터: 분류를 기억해서 입력하지 않게 하기 | Planned |
| N03 | P2 | 출처·구독: 현재 출처 보기 탭 표시 | Planned |
| N04 | P2 | 출처 요청: 현재 작업에 맞는 로그인 안내 | Planned |
| N05 | P2 | 공지 새로고침: 장시간 확인의 범위와 진행 상태 | Planned |
| N06 | P2 | 내 공지 상태: 개인 피드와 갱신 상태의 범위 맞추기 | Planned |
| N07 | P2 | 요청 취소: 지원 예정과 내 요청 취소를 구별 | Planned |
| Q01 | P2 | Q&A 검색: 빈 검색 결과에서 한 번에 초기화 | Planned |
| Q02 | P1 | 질문 작성: 작성 초안의 메뉴 이동·복구 | Implemented, verification pending |
| Q03 | P2 | 답변 작성·수정: 답변 유형과 근거 입력을 먼저 이해시키기 | Planned |
| Q04 | P2 | 도움·현재성·채택: 평가 뒤 현재 위치와 펼침 상태 유지 | Planned |
| Q05 | P2 | 댓글: 빈 댓글과 작성 자격의 길찾기 | Planned |
| Q06 | P2 | 댓글 삭제: 즉시 삭제의 실수 방지 | Planned |
| Q07 | P2 | 수정 이력·채택 당시 버전: 현재와 과거의 차이를 읽기 쉽게 | Planned |
| Q08 | P2 | 신고·재검토: 제출자가 필요한 문장 중심으로 정리 | Planned |
| Q09 | P3 | 신고 접수 내역: 동일한 접수 카드를 식별하기 | Planned |
| T01 | P1 | 시간표 초안: 메뉴 이동 후 시간표 초안 보존 | Implemented, verification pending |
| T02 | P1 | 모바일 시간표: 과목 검색을 처음부터 찾을 수 있게 | Implemented, verification pending |
| T03 | P1 | 모바일 강좌 목록: 핵심 과목 정보를 가로 이동 없이 비교 | Implemented, verification pending |
| T04 | P2 | 주간 시간표: 좁은 화면의 중첩 스크롤 줄이기 | Implemented, verification pending |
| T05 | P2 | 강좌 검색: 검색어 입력을 바로 노출 | Planned |
| T06 | P2 | 강좌 검색 상태: 검색·페이지를 뒤로 가기와 복구에 연결 | Planned |
| T07 | P2 | 과목 담기·빼기: 변경을 즉시 알아보고 되돌리기 | Implemented, verification pending |
| R01 | P2 | 알림함: 알림마다 어떤 글인지 식별 | Planned |
| R02 | P2 | 푸시 설정: 기기 상태와 알림 종류의 결과 설명 | Planned |
| R03 | P2 | 푸시 권한: 권한 거부·미지원 복구를 구체화 | Planned |
| M01 | P1 | 운영 조치: 숨김·제한 등 조치의 최종 확인 | Implemented, verification pending |
| M02 | P2 | 운영 목록: 처리 대상을 빠르게 식별·찾기 | Planned |
| M03 | P2 | 기본 구독 관리: 모바일 복수 선택을 이해하기 쉽게 | Planned |
| M04 | P2 | 운영 오류: 권한 없음·상태 변경·서비스 실패 구분 | Planned |
