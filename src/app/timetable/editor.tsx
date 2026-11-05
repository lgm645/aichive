"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { clock, courseCodes, overlaps, semesterKey, semesterLabel, weekdays, type Course, type SavedTimetable, type Semester } from "../../timetable/public";
import { dayMeetings } from "../../timetable/layout";
import styles from "./timetable.module.css";

interface SemesterOption extends Semester { count: number; coverage: string; importedAt: string; departments: string[]; sourceUrl: string; }
interface Results { courses: Course[]; total: number; page: number; hasMore: boolean; }
interface Props {
  semester: SemesterOption;
  semesters: SemesterOption[];
  initialResults: Results;
  initialSaved: SavedTimetable;
  initialSelected: Course[];
  accountState: "guest" | "ready" | "unavailable";
}

function WeeklyView({ courses }: { courses: Course[] }) {
  const meetings = courses.flatMap(course => course.meetings);
  const start = Math.min(9 * 60, ...meetings.map(meeting => Math.floor(meeting.start / 60) * 60));
  const end = Math.max(18 * 60, ...meetings.map(meeting => Math.ceil(meeting.end / 60) * 60));
  const height = (end - start) * .9;
  const days = meetings.some(meeting => meeting.day >= 5) ? weekdays : weekdays.slice(0, 5);
  return <div className={styles.weekScroll} role="region" aria-label="주간 시간표. 좁은 화면에서 좌우로 스크롤할 수 있습니다." tabIndex={0}>
    <div className={styles.week} style={{ gridTemplateColumns: `3rem repeat(${days.length}, minmax(7.5rem, 1fr))` }}>
      <div aria-hidden="true"><div className={styles.dayLabel}>시간</div><div className={styles.hourRail} style={{ height }}>
        {Array.from({ length: (end - start) / 60 }, (_, index) => <span key={index} style={{ top: index * 54 }}>{clock(start + index * 60)}</span>)}
      </div></div>
      {days.map((day, index) => <section key={day} aria-label={`${day}요일`}>
        <h3 className={styles.dayLabel}>{day}</h3><div className={styles.day} style={{ height }}>
          {Array.from({ length: (end - start) / 60 }, (_, hour) => <div key={hour} className={styles.hourLine} style={{ top: hour * 54 }} />)}
          {dayMeetings(courses, index).map((meeting, position) => <div key={`${meeting.course.code}:${position}`} className={styles.meeting}
            style={{ top: (meeting.start - start) * .9, height: (meeting.end - meeting.start) * .9, left: `${meeting.lane / meeting.lanes * 100}%`, width: `${100 / meeting.lanes}%` }}
            title={`${meeting.course.name} · ${clock(meeting.start)}–${clock(meeting.end)} · ${meeting.course.location}`}>
            <strong>{meeting.course.name}</strong><span>{clock(meeting.start)}–{clock(meeting.end)}</span><span>{meeting.course.instructor}</span>
          </div>)}
        </div>
      </section>)}
    </div>
  </div>;
}

export function TimetableEditor({ semester, semesters, initialResults, initialSaved, initialSelected, accountState }: Props) {
  const router = useRouter();
  const [selected, setSelected] = useState(initialSelected);
  const [unknownCodes, setUnknownCodes] = useState(initialSaved.codes.filter(code => !initialSelected.some(course => course.code === code)));
  const [saved, setSaved] = useState(initialSaved);
  const [query, setQuery] = useState("");
  const [department, setDepartment] = useState("");
  const [page, setPage] = useState(1);
  const [results, setResults] = useState(initialResults);
  const [searchState, setSearchState] = useState<"ready" | "loading" | "error">("ready");
  const [searchAttempt, setSearchAttempt] = useState(0);
  const [saveState, setSaveState] = useState<"ready" | "saving" | "saved" | "error" | "conflict">("ready");
  const [canSave, setCanSave] = useState(accountState === "ready");
  const [reloadState, setReloadState] = useState<"ready" | "loading" | "error">("ready");
  const [confirmReload, setConfirmReload] = useState(false);
  const [pendingSemester, setPendingSemester] = useState<string | null>(null);
  const busy = saveState === "saving" || reloadState === "loading";
  const codes = courseCodes([...selected.map(course => course.code), ...unknownCodes]);
  const dirty = JSON.stringify(codes) !== JSON.stringify(saved.codes);
  const conflicting = selected.filter(course => selected.some(other => other !== course && overlaps(course, other)));

  useEffect(() => {
    const abort = new AbortController();
    setSearchState("loading");
    const timer = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ year: String(semester.year), term: semester.term, q: query, department, page: String(page) });
        const response = await fetch(`/timetable/courses?${params}`, { signal: abort.signal });
        if (!response.ok) throw new Error();
        const data: Results = await response.json();
        if (!abort.signal.aborted) { setResults(data); setSearchState("ready"); }
      } catch { if (!abort.signal.aborted) setSearchState("error"); }
    }, 200);
    return () => { abort.abort(); clearTimeout(timer); };
  }, [semester.year, semester.term, query, department, page, searchAttempt]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function selectCourse(course: Course) {
    setSelected(current => current.some(item => item.code === course.code) ? current : [...current, course]);
    setSaveState("ready");
  }
  async function save() {
    setSaveState("saving");
    try {
      const response = await fetch("/timetable/api", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ year: semester.year, term: semester.term, codes, version: saved.version }) });
      if (response.status === 409) { setSaveState("conflict"); return; }
      if (!response.ok) throw new Error();
      const data: SavedTimetable = await response.json();
      setSaved(data); setSaveState("saved");
    } catch { setSaveState("error"); }
  }
  async function reloadSaved() {
    setReloadState("loading");
    try {
      const response = await fetch(`/timetable/api?year=${semester.year}&term=${semester.term}`, { cache: "no-store" });
      if (!response.ok) throw new Error();
      const data: SavedTimetable & { courses: Course[] } = await response.json();
      setSelected(data.courses);
      setUnknownCodes(data.codes.filter(code => !data.courses.some(course => course.code === code)));
      setSaved({ codes: data.codes, version: data.version });
      setCanSave(true); setSaveState("ready"); setReloadState("ready"); setConfirmReload(false);
    } catch { setReloadState("error"); }
  }
  function requestReload() {
    if (dirty) setConfirmReload(true);
    else void reloadSaved();
  }
  function changeSemester(key: string) {
    const value = semesters.find(item => semesterKey(item) === key);
    if (value) router.push(`/timetable?year=${value.year}&term=${value.term}`);
  }

  return <>
    <div className={styles.titleRow}><div><h1>시간표</h1><p>내 분반을 찾아 담고, 한 주의 수업을 확인하세요.</p></div>
      <label className={styles.semester}>학기<select value={semesterKey(semester)} disabled={busy} onChange={event => {
        if (dirty) setPendingSemester(event.target.value);
        else changeSemester(event.target.value);
      }}>{semesters.map(item => <option key={semesterKey(item)} value={semesterKey(item)}>{semesterLabel(item)}</option>)}</select></label>
    </div>
    {pendingSemester && <div role="alert" className={styles.notice}>저장하지 않은 변경사항이 있습니다. 다른 학기로 이동할까요? <button type="button" onClick={() => changeSemester(pendingSemester)}>저장하지 않고 이동</button> <button type="button" onClick={() => setPendingSemester(null)}>계속 편집</button></div>}
    <div className={styles.workspace}>
      <section className={styles.planner} aria-labelledby="my-timetable-title">
        <div className={styles.sectionHeading}><div><h2 id="my-timetable-title">내 시간표</h2><p>{selected.length + unknownCodes.length}과목 · {selected.reduce((sum, course) => sum + course.credits, 0)}학점 · 나만 보기</p></div>
          <button type="button" onClick={save} disabled={!canSave || !dirty || busy}>{saveState === "saving" ? "저장 중…" : "시간표 저장"}</button>
        </div>
        {accountState === "guest" && <p className={styles.notice}>과목을 담아 미리 볼 수 있습니다. <Link href="/login?next=%2Ftimetable">로그인하면 내 시간표를 저장할 수 있어요.</Link></p>}
        {accountState === "unavailable" && !canSave && <p role="alert" className={styles.notice}>저장된 시간표를 불러오지 못했습니다. <button type="button" onClick={requestReload} disabled={reloadState === "loading"}>다시 불러오기</button></p>}
        <p role="status" className={styles.saveStatus}>{saveState === "saved" ? "시간표를 저장했습니다." : dirty ? "저장하지 않은 변경사항이 있습니다." : canSave ? "저장된 시간표입니다." : ""}</p>
        {saveState === "error" && <p role="alert">저장하지 못했습니다. 편집한 내용이 남아 있으니 다시 저장해주세요.</p>}
        {saveState === "conflict" && <div role="alert" className={styles.notice}>다른 창에서 시간표가 바뀌었습니다. 현재 선택한 과목을 확인한 뒤 저장된 표를 다시 불러와주세요. <button type="button" onClick={requestReload} disabled={reloadState === "loading"}>저장된 표 불러오기</button></div>}
        {confirmReload && <div role="alert" className={styles.notice}>저장된 표를 불러오면 지금 편집한 내용이 사라집니다. <button type="button" onClick={reloadSaved} disabled={reloadState === "loading"}>편집 취소하고 불러오기</button> <button type="button" onClick={() => setConfirmReload(false)} disabled={reloadState === "loading"}>계속 편집</button></div>}
        {reloadState === "error" && <p role="alert">불러오지 못했습니다. 잠시 후 다시 시도해주세요.</p>}
        {conflicting.length > 0 && <p role="alert" className={styles.notice}>수업시간이 겹칩니다. {conflicting.map(course => course.name).join(", ")}</p>}
        {!selected.length && !unknownCodes.length && <p className={styles.empty}>아래 강좌 목록에서 수업을 담으면 여기에 시간표가 만들어집니다.</p>}
        <WeeklyView courses={selected} />
        <ul className={styles.selected} aria-label="담은 과목">
          {selected.map(course => <li key={course.code}><div><strong>{course.name}</strong><span>{course.code} · {course.instructor || "담당교수 미정"} · {course.credits}학점</span><span>{course.rawTime || "시간 미정"}{course.location && ` · ${course.location}`}</span></div>
            <button type="button" disabled={busy} aria-label={`${course.name} ${course.code} 빼기`} onClick={() => { setSelected(current => current.filter(item => item.code !== course.code)); setSaveState("ready"); }}>빼기</button></li>)}
          {unknownCodes.map(code => <li key={code}><div><strong>{code}</strong><span>현재 목록에서 정보를 찾을 수 없는 저장 과목입니다.</span></div><button type="button" disabled={busy} onClick={() => { setUnknownCodes(current => current.filter(item => item !== code)); setSaveState("ready"); }}>빼기</button></li>)}
        </ul>
      </section>
      <section className={styles.catalog} aria-labelledby="course-search-title">
        <h2 id="course-search-title">강좌 검색</h2>
        <div className={styles.searchFields}><label>과목명·강좌번호·담당교수<input type="search" value={query} maxLength={100} placeholder="예. 자료구조, COME0331" onChange={event => { setQuery(event.target.value); setPage(1); }} /></label>
          <label>개설학과<select value={department} onChange={event => { setDepartment(event.target.value); setPage(1); }}><option value="">전체 학과</option>{semester.departments.map(item => <option key={item}>{item}</option>)}</select></label>
        </div>
        <p className={styles.catalogMeta}>{semesterLabel(semester)} · 저장된 {semester.count.toLocaleString("ko")}개 강좌{semester.coverage === "partial" && " · 일부 과목만 등록됨"} · {semester.importedAt.slice(0, 10)} 기준 <a href={semester.sourceUrl} target="_blank" rel="noreferrer">학교 원문</a></p>
        <p role="status">{searchState === "loading" ? "강좌를 찾고 있습니다…" : searchState === "error" ? "검색 결과를 불러오지 못했습니다." : `${results.total.toLocaleString("ko")}개 강좌 검색됨`}</p>
        {searchState === "error" && <button type="button" onClick={() => setSearchAttempt(value => value + 1)}>검색 다시 시도</button>}
        {searchState === "ready" && results.total === 0 && <p className={styles.empty}>검색한 강좌가 없습니다. 과목명의 일부나 다른 강좌번호로 찾아보세요.</p>}
        <ul className={styles.courseList} aria-label="강좌 검색 결과" aria-busy={searchState === "loading"}>
          {results.courses.map(course => {
            const added = codes.includes(course.code), conflict = selected.some(item => overlaps(course, item));
            return <li key={course.code}><div><h3>{course.name}</h3><p>{course.code} · {course.instructor || "담당교수 미정"} · {course.credits}학점</p><p>{course.department} · {course.category}</p><p>{course.rawTime || "시간 미정"}</p>{course.location && <p>{course.location}</p>}{!added && conflict && <p className={styles.warning}>담은 수업과 시간이 겹칩니다.</p>}</div>
              <button type="button" disabled={added || codes.length >= 40 || busy || searchState !== "ready"} aria-label={`${course.name} ${course.code} ${added ? "담김" : "담기"}`} onClick={() => selectCourse(course)}>{added ? "담김" : "담기"}</button></li>;
          })}
        </ul>
        {codes.length >= 40 && <p role="status">한 학기에 최대 40개 강좌를 담을 수 있습니다.</p>}
        <nav className={styles.pagination} aria-label="강좌 검색 페이지"><button type="button" disabled={page <= 1 || searchState === "loading"} onClick={() => setPage(page - 1)}>이전</button><span>{page}페이지</span><button type="button" disabled={!results.hasMore || searchState === "loading"} onClick={() => setPage(page + 1)}>다음</button></nav>
      </section>
    </div>
  </>;
}
