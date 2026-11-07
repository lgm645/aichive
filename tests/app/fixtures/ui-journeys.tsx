import { createRoot } from "react-dom/client";
import { ResilientForm } from "../../../src/ui/resilient-form";
import { PasswordInput } from "../../../src/ui/password-field";
import { QuestionComposer } from "../../../src/app/qna/question-composer";
import { TimetableWorkspace } from "../../../src/timetable/ui/editor";
import type { TimetableEditorData } from "../../../src/timetable/contracts";
import "../../../src/app/globals.css";
const course = { code: "COMP0204-001", name: "자료구조와 프로그래밍 실습", instructor: "합성 교수", department: "인공지능전공", category: "전공", credits: 3, location: "합성 강의실 101", rawTime: "월 09:00–10:30, 수 09:00–10:30", meetings: [{ day: 0, start: 540, end: 630 }, { day: 2, start: 540, end: 630 }] };
const semester = { year: 2026, term: "2" as const, count: 2, coverage: "complete", importedAt: "2026-11-08T00:00:00Z", sourceUrl: "https://example.edu", scopes: [], categories: ["전공"] };
export const fixtureData: TimetableEditorData = { semester, semesters: [semester], initialResults: { courses: [course, { ...course, code: "COMP0204-002", instructor: "합성 교수 2" }], total: 2, page: 1, hasMore: false, selectedCourses: [], authoritativeSelection: true, freshness: { status: "fresh", checkedAt: "2026-11-08T00:00:00Z" } }, initialTimetables: [], initialSaved: null, initialSelected: [], accountState: "guest", draftScope: "guest" };
function App() {
  const path = location.pathname;
  const member = new URLSearchParams(location.search).get("role") === "member";
  return <><header className="wrap"><strong>AICHIVE · 격리 합성 동작 검토</strong><p>실제 계정·DB·메일·수집에 연결하지 않습니다.</p><nav><a href="/timetable">시간표</a> · <a href="/question">질문 작성</a> · <a href="/form">입력 실패</a> · <a href="/confirm">중요 조치 확인</a> · <a href="/other">다른 화면</a></nav></header><main id="main-content">
    {path === "/timetable" ? <TimetableWorkspace initialData={{ ...fixtureData, accountState: member ? "ready" : "guest", draftScope: member ? "account:fixture-a" : "guest" }} /> :
      path === "/question" ? <div className="wrap"><h1>질문 작성</h1><QuestionComposer titleMax={200} bodyMax={10000} initialSemester={semester} draftScope="account:fixture-a" /></div> :
      path === "/form" || path === "/confirm" ? <div className="wrap"><h1>{path === "/confirm" ? "중요 조치 확인" : "입력 실패 복구"}</h1><ResilientForm action="/fixture/action" method="post" confirmation={path === "/confirm" ? "합성 대상에 대한 조치를 제출할까요?" : undefined}><input type="hidden" name="operation" value="fixture" /><label>설명<textarea name="body" required defaultValue="유지되어야 하는 설명" /></label><PasswordInput /><button type="submit">검토 내용 저장</button></ResilientForm></div> :
      <div className="wrap"><h1>다른 화면</h1><p>메뉴 이동 후 초안 복원을 확인하세요.</p></div>}
  </main></>;
}
createRoot(document.getElementById("root")!).render(<App />);

