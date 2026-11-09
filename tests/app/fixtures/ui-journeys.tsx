import { QueueList } from "../../../src/ui/queue-list";
import { ContextLink, BackToList, ListContextProvider } from "../../../src/ui/navigation-context";
import { listContext } from "../../../src/ui/list-context";
import { FieldError } from "../../../src/ui/form-feedback";
import { ReadFailure } from "../../../src/ui/read-failure";
import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";
import { ResilientForm } from "../../../src/ui/resilient-form";
import { PasswordInput } from "../../../src/ui/password-field";
import { QuestionComposer } from "../../../src/app/qna/question-composer";
import { TimetableWorkspace } from "../../../src/timetable/ui/editor";
import type { TimetableEditorData } from "../../../src/timetable/contracts";
import { DraftSession } from "../../../src/app/draft-session";
import { syncDraftEpoch } from "../../../src/ui/draft-store";
import { SourceRequestDecision } from "../../../src/app/notices/manage/request-decision";
import "../../../src/app/globals.css";
const course = { code: "COMP0204-001", name: "자료구조와 프로그래밍 실습", instructor: "합성 교수", department: "인공지능전공", category: "전공", credits: 3, location: "합성 강의실 101", rawTime: "월 09:00–10:30, 수 09:00–10:30", meetings: [{ day: 0, start: 540, end: 630 }, { day: 2, start: 540, end: 630 }] };
const semester = { year: 2026, term: "2" as const, count: 2, coverage: "complete", importedAt: "2026-11-08T00:00:00Z", sourceUrl: "https://example.edu", scopes: [], categories: ["전공"] };
const otherSemester = { ...semester, term: "1" as const };
export const fixtureData: TimetableEditorData = { semester, semesters: [semester, otherSemester], initialResults: { courses: [course, { ...course, code: "COMP0204-002", instructor: "합성 교수 2" }], total: 2, page: 1, hasMore: false, selectedCourses: [], authoritativeSelection: true, freshness: { status: "fresh", checkedAt: "2026-11-08T00:00:00Z" } }, initialTimetables: [], initialSaved: null, initialSelected: [], accountState: "guest", draftScope: "guest" };
const fixtureFetch = window.fetch.bind(window);
window.fetch = (input, init) => {
  const url = new URL(input instanceof Request ? input.url : input, location.origin);
  if (url.origin === location.origin && url.pathname === "/timetable/courses" && !init?.method) {
    const all = fixtureData.initialResults.courses;
    const query = url.searchParams.get("q") ?? "";
    const courses = all.filter(item => (item.name + item.instructor + item.code).includes(query));
    return Promise.resolve(Response.json({ ...fixtureData.initialResults, courses, total: courses.length,
      selectedCourses: all.filter(item => url.searchParams.getAll("selected").includes(item.code)) }));
  }
  if (url.origin === location.origin && url.pathname === "/timetable/api" && url.searchParams.get("workspace") === "1" && !init?.method) {
    const epoch = syncDraftEpoch();
    const member = new URLSearchParams(location.search).get("role") === "member";
    return Promise.resolve(Response.json({ ...fixtureData, semester: url.searchParams.get("term") === "1" ? otherSemester : semester,
      accountState: member ? "ready" : "guest", draftScope: member ? "account:fixture-a" + (epoch ? ":" + epoch : "") : "guest" }));
  }
  return fixtureFetch(input, init);
};
function FollowupFixture(){
 const params=new URLSearchParams(location.search);
 if(location.pathname==="/qna/moderation")return <div className="wrap"><h1>합성 운영 대기열</h1><QueueList label="검토 대기열" path="/qna/moderation" query={params.get("q")??""} status={params.get("status")??""} statuses={{pending:"접수됨",reviewing:"검토 중"}} paging={{page:Number(params.get("page")??2),hasMore:true}} groups={[{title:"신고 사건",empty:"대기 항목이 없습니다.",entries:[{id:"case-a",status:"pending",text:"case-a 가람 합성 대상",content:<article><h3><ContextLink href="/qna/moderation/case-a">가람 합성 대상</ContextLink></h3><ResilientForm action="/fixture/action"><input type="hidden" name="operation" value="fixture"/><label>가람 검토 사유<textarea name="internal_reason" defaultValue="원래 검토 사유"/><FieldError name="internal_reason"/></label><button type="submit">사유 저장</button></ResilientForm></article>},{id:"case-b",status:"reviewing",text:"case-b 나래 합성 대상",content:<article><h3><ContextLink href="/qna/moderation/case-b">나래 합성 대상</ContextLink></h3><p>검토 중인 합성 항목</p></article>}]}]}/></div>;
 if(location.pathname.startsWith("/qna/moderation/"))return <ListContextProvider value={listContext(params.get("returnTo"),"")||undefined}><div className="wrap"><h1>합성 사건 상세</h1><BackToList fallback="/qna/moderation" label="검토하던 목록으로"/><p>필터와 페이지의 복귀만 검증합니다.</p></div></ListContextProvider>;
 if(location.pathname==="/field-errors")return <div className="wrap"><h1>입력 오류 연결 검증</h1><ResilientForm action="/fixture/action?code=nickname_taken"><input type="hidden" name="operation" value="profile"/><label>닉네임<input name="nickname" required maxLength={12} aria-describedby="nickname-help"/><FieldError name="nickname"/></label><p id="nickname-help">합성 닉네임을 입력하세요.</p><label>검토 본문<textarea name="body" required maxLength={20}/><FieldError name="body"/></label><button type="submit">입력 검증</button></ResilientForm><ResilientForm action="/fixture/action?code=invalid_evidence"><input type="hidden" name="operation" value="answer"/><label>근거 파일<input type="file" name="evidence" accept="image/png,image/jpeg" data-max-bytes={1048576}/><FieldError name="evidence"/></label><button type="submit">파일 오류 응답 확인</button></ResilientForm></div>;
 const code=params.get("code")??"unavailable",error=Object.assign(new Error("synthetic-private-diagnostic"),{code});
 return <div className="wrap"><h1>운영 오류 복구 검증</h1><ReadFailure error={error} listHref="/qna/moderation" retryHref="/recovery"/></div>;
}
function App() {
  const path = location.pathname;
  const params = new URLSearchParams(location.search), member = params.get("role") === "member";
  const [epoch, setEpoch] = useState(syncDraftEpoch);
  const [refreshHeld, setRefreshHeld] = useState(false);
  useEffect(() => {
    const refresh = () => {
      if (new URLSearchParams(location.search).has("holdRefresh")) setRefreshHeld(true);
      else setEpoch(syncDraftEpoch());
    };
    window.addEventListener("fixture-refresh", refresh);
    return () => window.removeEventListener("fixture-refresh", refresh);
  }, []);
  const accountScope = "account:fixture-a" + (epoch ? ":" + epoch : "");
  const activeSemester = params.get("term") === "1" ? otherSemester : semester;
  return <><DraftSession/><header className="wrap"><strong>AICHIVE · 격리 합성 동작 검토</strong><p>실제 계정·DB·메일·수집에 연결하지 않습니다.</p><nav><a href="/timetable">시간표</a> · <a href="/question">질문 작성</a> · <a href="/form">입력 실패</a> · <a href="/confirm">중요 조치 확인</a> · <a href="/other">다른 화면</a></nav>
    {params.has("holdRefresh") && <section aria-label="합성 세션 변경">
      <form method="post" action="/fixture/logout" target="fixture-logout-target"><button type="submit">합성 세션 종료</button></form>
      <iframe title="합성 세션 응답" name="fixture-logout-target" src="/fixture-empty"/>
      <button type="button" onClick={() => window.dispatchEvent(new Event("focus"))}>세션 변경 감지</button>
      <p role="status">{refreshHeld ? "화면 갱신 보류됨" : "화면 갱신 보류 대기"}</p>
    </section>}
  </header><main id="main-content">
    {path.startsWith("/qna/moderation")||path==="/field-errors"||path==="/recovery" ? <FollowupFixture/> : path === "/timetable" ? <TimetableWorkspace key={accountScope} initialData={{ ...fixtureData, semester: activeSemester, accountState: member ? "ready" : "guest", draftScope: member ? accountScope : "guest" }} /> :
      path === "/question" ? <div className="wrap"><h1>질문 작성</h1><QuestionComposer key={accountScope} titleMax={200} bodyMax={10000} initialSemester={semester} draftScope={accountScope} /></div> :
      path === "/login" ? <div className="wrap"><h1>합성 로그인</h1><a href="/timetable?role=member">합성 회원으로 시간표 열기</a></div> :
      path === "/logout" ? <div className="wrap"><h1>합성 로그아웃</h1><form method="post" action="/fixture/logout"><button type="submit">기본 POST로 로그아웃</button></form></div> :
      path === "/fixture-done" ? <div className="wrap"><h1>합성 제출 완료</h1></div> :
      path === "/source-decision" ? <div className="wrap"><h1>출처 요청 검증</h1><ResilientForm action="/fixture/action" confirmation="합성 출처 검토를 확인할까요?"><SourceRequestDecision reviewing={false} sources={[{source_id:"demo",display_name:"합성 출처"}]}/><label>공개 처리 사유<textarea name="public_reason" required/></label><button type="submit">검토 결과 저장</button></ResilientForm></div> :
      path === "/form" || path === "/confirm" ? <div className="wrap"><h1>{path === "/confirm" ? "중요 조치 확인" : "입력 실패 복구"}</h1><ResilientForm action={params.has("success") ? "/fixture/action?success=1" : "/fixture/action"} method="post" confirmation={path === "/confirm" ? "합성 대상에 대한 조치를 제출할까요?" : undefined}><input type="hidden" name="operation" value="fixture" /><label>설명<textarea name="body" required defaultValue="유지되어야 하는 설명" /></label><PasswordInput /><button type="submit">검토 내용 저장</button></ResilientForm></div> :
      <div className="wrap"><h1>다른 화면</h1><p>메뉴 이동 후 초안 복원을 확인하세요.</p></div>}
  </main></>;
}
createRoot(document.getElementById("root")!).render(<App />);

