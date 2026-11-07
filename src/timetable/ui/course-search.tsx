"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { overlaps, semesterLabel, weekdays, type Course, type ScopeNode } from "../public";
import type { LiveCourseResults, TimetableSemester } from "../contracts";
import { creditOptions, emptyFilters, findScope, gradeOptions, keywordTypes, searchParameters, sortOptions, type CourseFilters } from "../search";
import styles from "./timetable.module.css";
import { restoreSearch, writeSearch } from "../search-state";

const koreaTime = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul", year: "numeric", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit",
});
const catalogStatus = {
  fresh: "학교 확인",
  stale: "학교 최신 정보 확인 지연 · 마지막 확인",
  refreshing: "학교 확인 중 · 표시 자료 기준",
  snapshot: "학교 최신 정보를 확인하지 못함 · 저장 자료 기준",
};
type FilterName = "scope" | "keyword" | "sort" | "times" | "grades" | "categories" | "credits";
const filterLabels: Record<FilterName, string> = { scope: "전공/영역", keyword: "검색어", sort: "정렬", times: "시간", grades: "학년", categories: "구분", credits: "학점" };
const names = (Object.keys(filterLabels) as FilterName[]).filter(name => name !== "keyword");
const multiNames = ["grades", "categories", "credits"];

function ScopeTree({ nodes, selected, choose }: { nodes: ScopeNode[]; selected: string; choose: (id: string) => void }) {
  return <ul className={styles.scopeTree}>{nodes.map(node => <li key={node.id}>{node.children?.length
    ? <details><summary>{node.label}</summary><button type="button" aria-pressed={selected === node.id} onClick={() => choose(node.id)}>{node.label} 전체</button><ScopeTree nodes={node.children} selected={selected} choose={choose} /></details>
    : <button type="button" aria-pressed={selected === node.id} onClick={() => choose(node.id)}>{node.label}</button>}</li>)}</ul>;
}

export function CourseSearch({ semester, initialResults, selected, selectedCodes, busy, searchRevision, add, updateSelection, persistSearch = true }: {
  semester: TimetableSemester; initialResults: LiveCourseResults; selected: Course[]; selectedCodes: string[]; busy: boolean;
  searchRevision: number;
  add: (course: Course) => void; updateSelection: (data: LiveCourseResults, requested: string[]) => void;
  persistSearch?: boolean;
}) {
  const [filters, setFilters] = useState(emptyFilters);
  const [open, setOpen] = useState<FilterName | null>(null);
  const [queryDraft, setQueryDraft] = useState("");
  const [typeDraft, setTypeDraft] = useState<CourseFilters["keywordType"]>("name");
  const [sortDraft, setSortDraft] = useState<CourseFilters["sort"]>("default");
  const [multiDraft, setMultiDraft] = useState<string[]>([]);
  const [timeDraft, setTimeDraft] = useState<number[]>([]);
  const [page, setPage] = useState(1);
  const [results, setResults] = useState(initialResults);
  const [state, setState] = useState<"ready" | "loading" | "error">("ready");
  const [attempt, setAttempt] = useState(0);
  const [checkingDelayed, setCheckingDelayed] = useState(false);
  const [restored, setRestored] = useState(false);
  const initialFilters = useRef(filters);
  const started = useRef(false);
  const panel = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const dragging = useRef<{ pointerId: number; chosen: boolean } | null>(null);
  const categories = semester.categories;
  const multiOptions = open === "grades" ? gradeOptions : open === "credits" ? creditOptions : categories;
  const currentCodes = useEffectEvent(() => selectedCodes);
  const receiveSelection = useEffectEvent((data: LiveCourseResults, requested: string[]) => updateSelection(data, requested));

  useEffect(() => {
    if (persistSearch && location.pathname === "/timetable") {
      try {
        const value = restoreSearch(new URLSearchParams(location.search));
        if (JSON.stringify(value.filters) !== JSON.stringify(emptyFilters()) || value.page !== 1) {
          setFilters(value.filters); setPage(value.page); setQueryDraft(value.filters.query); setTypeDraft(value.filters.keywordType);
        }
      } catch { /* Malformed query parameters do not prevent opening the catalog. */ }
    }
    setRestored(true);
  }, [persistSearch]);
  useEffect(() => {
    if (restored && persistSearch && location.pathname === "/timetable") {
      const url = writeSearch(new URL(location.href), filters, semester.year, semester.term, page);
      history.replaceState(history.state, "", url.pathname + url.search + url.hash);
    }
  }, [restored, persistSearch, filters, semester.year, semester.term, page]);
  useEffect(() => {
    if (!restored) return;
    if (!started.current && filters === initialFilters.current && page === 1 && !attempt && !searchRevision && initialResults.freshness.status !== "refreshing") return;
    started.current = true;
    const abort = new AbortController();
    let retry: ReturnType<typeof setTimeout> | undefined;
    async function search(remaining: number) {
      const requested = currentCodes();
      const params = searchParameters(filters, semester.year, semester.term, page);
      for (const code of requested) params.append("selected", code);
      try {
        const response = await fetch(`/timetable/courses?${params}`, { signal: AbortSignal.any([abort.signal, AbortSignal.timeout(30000)]), cache: "no-store" });
        if (!response.ok) throw new Error();
        const data: LiveCourseResults = await response.json();
        if (abort.signal.aborted) return;
        setResults(data);
        receiveSelection(data, requested);
        setState("ready");
        if (data.freshness.status === "refreshing" && remaining > 0) {
          retry = setTimeout(() => void search(remaining - 1), 2000);
        } else {
          setCheckingDelayed(data.freshness.status === "refreshing");
        }
      } catch { if (!abort.signal.aborted) setState("error"); }
    }
    setState("loading");
    setCheckingDelayed(false);
    void search(4);
    return () => { abort.abort(); clearTimeout(retry); };
  }, [restored, filters, semester.year, semester.term, page, attempt, searchRevision, initialResults.freshness.status]);
  useEffect(() => {
    if (open) panel.current?.querySelector<HTMLElement>(open === "keyword" ? 'input[type="search"]' : "input,button,summary")?.focus();
  }, [open]);
  useEffect(() => {
    const stop = () => { dragging.current = null; };
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    window.addEventListener("blur", stop);
    return () => { window.removeEventListener("pointerup", stop); window.removeEventListener("pointercancel", stop); window.removeEventListener("blur", stop); };
  }, []);

  function close() { dragging.current = null; setOpen(null); trigger.current?.focus(); }
  function apply(update: Partial<CourseFilters>) { setFilters(current => ({ ...current, ...update })); setPage(1); close(); }
  function show(name: FilterName, button: HTMLButtonElement) {
    if (open === name) { close(); return; }
    trigger.current = button;
    setQueryDraft(filters.query); setTypeDraft(filters.keywordType); setSortDraft(filters.sort); setTimeDraft(filters.times);
    if (name === "grades" || name === "categories" || name === "credits") {
      const options = name === "grades" ? gradeOptions : name === "credits" ? creditOptions : categories;
      setMultiDraft(filters[name].length ? filters[name] : options);
    }
    setOpen(name);
  }
  function reset(name: FilterName) {
    const defaults = emptyFilters();
    if (name === "keyword") apply({ query: "", keywordType: "name" });
    else apply({ [name]: defaults[name] });
  }
  function caption(name: FilterName) {
    if (name === "scope") return filters.scope ? findScope(semester.scopes, filters.scope)?.label ?? "전체" : "전체";
    if (name === "keyword") return filters.query ? `${keywordTypes[filters.keywordType]} ${filters.query}` : "없음";
    if (name === "sort") return sortOptions[filters.sort];
    return filters[name].length ? `${filters[name].length}개 선택` : "전체";
  }
  function toggleTime(slot: number, value?: boolean) {
    setTimeDraft(current => {
      const chosen = value ?? !current.includes(slot);
      return chosen ? [...new Set([...current, slot])] : current.filter(item => item !== slot);
    });
  }
  function toggleTimeGroup(slots: number[]) {
    setTimeDraft(current => slots.every(slot => current.includes(slot)) ? current.filter(slot => !slots.includes(slot)) : [...new Set([...current, ...slots])]);
  }
  const gradeLabel = (value: string) => value === "other" ? "기타" : `${value}학년`;
  const creditLabel = (value: string) => value === "4+" ? "4학점 이상" : `${value}학점`;

  return <section className={styles.catalog} aria-labelledby="course-search-title">
    <div className={styles.sectionHeading}><h2 id="course-search-title">수업 목록에서 검색</h2><button type="button" onClick={() => { setFilters(emptyFilters()); setPage(1); close(); }}>조건 초기화</button></div>
    <form className={styles.directSearch} role="search" aria-label="강좌 검색" onSubmit={event => { event.preventDefault(); apply({ query: queryDraft.trim(), keywordType: typeDraft }); }}>
      <label>검색 대상<select value={typeDraft} onChange={event => setTypeDraft(event.target.value as CourseFilters["keywordType"])}>{Object.entries(keywordTypes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <label>검색어<input type="search" value={queryDraft} maxLength={100} placeholder="과목명, 교수명, 과목코드 등" onChange={event => setQueryDraft(event.target.value)} /></label><button type="submit">검색</button>
    </form>
    {filters.query && <p>현재 검색: {keywordTypes[filters.keywordType]} “{filters.query}” <button type="button" onClick={() => { setQueryDraft(""); apply({ query: "" }); }}>검색어 지우기</button></p>}
    <div className={styles.filterBar} aria-label="강좌 검색 조건">{names.map(name => <div className={styles.filterChip} key={name}>
      <button type="button" aria-expanded={open === name} aria-controls="course-filter-panel" onClick={event => show(name, event.currentTarget)}><span>{filterLabels[name]}</span><strong>{caption(name)}</strong></button>
      {caption(name) !== "전체" && caption(name) !== "없음" && caption(name) !== "기본" && <button type="button" className={styles.resetFilter} aria-label={`${filterLabels[name]} 초기화`} onClick={() => reset(name)}>초기화</button>}
    </div>)}</div>
    {open && <div id="course-filter-panel" ref={panel} className={styles.filterPanel} role="group" aria-label={`${filterLabels[open]} 선택`} onKeyDown={event => { if (event.key === "Escape") close(); }}>
      <div className={styles.panelTitle}><h3>{filterLabels[open]}</h3><button type="button" onClick={close}>닫기</button></div>
      {open === "scope" && <><button type="button" onClick={() => apply({ scope: "" })}>전체 과목</button>{semester.scopes.length ? <ScopeTree nodes={semester.scopes} selected={filters.scope} choose={id => apply({ scope: id })} /> : <p>이 학기의 전공·영역 분류가 아직 없습니다. 검색어로 과목을 찾아보세요.</p>}</>}
      {open === "keyword" && <form onSubmit={event => { event.preventDefault(); apply({ query: queryDraft.trim(), keywordType: typeDraft }); }}>
        <fieldset className={styles.choiceGrid}><legend>검색 대상</legend>{Object.entries(keywordTypes).map(([value, label]) => <label key={value}><input type="radio" name="keyword-type" checked={typeDraft === value} onChange={() => setTypeDraft(value as CourseFilters["keywordType"])} />{label}</label>)}</fieldset>
        <label className={styles.keywordInput}>검색어<input type="search" autoFocus value={queryDraft} maxLength={100} placeholder="검색할 내용을 입력하세요" onChange={event => setQueryDraft(event.target.value)} /></label><button type="submit">검색</button>
      </form>}
      {open === "sort" && <form onSubmit={event => { event.preventDefault(); apply({ sort: sortDraft }); }}>
        <fieldset className={styles.choiceGrid}><legend>목록 정렬</legend>{(["default", "code", "name"] as const).map(value => <label key={value}><input type="radio" name="course-sort" checked={sortDraft === value} onChange={() => setSortDraft(value)} />{sortOptions[value]}</label>)}
          {(["competition-high", "competition-low"] as const).map(value => <label key={value}><input type="radio" name="course-sort" checked={sortDraft === value} onChange={() => setSortDraft(value)} />{sortOptions[value]}</label>)}
        </fieldset><p>경쟁률은 학교의 수강신청 인원을 정원으로 나눈 값입니다.</p><button type="submit">적용</button>
      </form>}
      {multiNames.includes(open) && <form onSubmit={event => { event.preventDefault(); apply({ [open]: multiDraft.length === multiOptions.length ? [] : multiDraft }); }}>
        <div className={styles.multiActions}><button type="button" onClick={() => setMultiDraft(multiOptions)}>전체 선택</button><button type="button" onClick={() => setMultiDraft([])}>선택 해제</button></div>
        <fieldset className={styles.choiceGrid}><legend>{filterLabels[open]} 복수 선택</legend>{multiOptions.map(value => <label key={value}><input type="checkbox" checked={multiDraft.includes(value)} onChange={event => setMultiDraft(current => event.target.checked ? [...current, value] : current.filter(item => item !== value))} />{open === "grades" ? gradeLabel(value) : open === "credits" ? creditLabel(value) : value}</label>)}</fieldset>
        {!multiDraft.length && <p role="status">하나 이상 선택해주세요.</p>}<button type="submit" disabled={!multiDraft.length}>적용</button>
      </form>}
      {open === "times" && <><p>선택한 시간 안에 모든 수업이 들어오는 과목만 검색합니다. 클릭하거나 드래그해 시간을 선택하세요.</p>
        <div className={styles.timeGridScroll}><table className={styles.timeGrid}><caption>요일별 검색 가능 시간</caption><thead><tr><th scope="col">시간</th>{weekdays.map((day, index) => <th scope="col" key={day}><button type="button" onClick={() => toggleTimeGroup(Array.from({ length: 16 }, (_, hour) => index * 24 + hour + 8))}>{day}</button></th>)}</tr></thead><tbody>
          {Array.from({ length: 16 }, (_, index) => index + 8).map(hour => <tr key={hour}><th scope="row"><button type="button" onClick={() => toggleTimeGroup(weekdays.map((_, day) => day * 24 + hour))}>{hour}시</button></th>{weekdays.map((day, index) => {
            const slot = index * 24 + hour, checked = timeDraft.includes(slot);
            return <td key={day}><button type="button" data-time-slot={slot} aria-pressed={checked} aria-label={`${day}요일 ${hour}시부터 ${hour + 1}시`}
              onPointerDown={event => { if (event.button === 0) { dragging.current = { pointerId: event.pointerId, chosen: !checked }; event.currentTarget.setPointerCapture(event.pointerId); toggleTime(slot, !checked); } }}
              onPointerMove={event => {
                const drag = dragging.current;
                if (!drag || drag.pointerId !== event.pointerId) return;
                const cell = event.currentTarget.ownerDocument.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLButtonElement>("button[data-time-slot]");
                if (cell && event.currentTarget.closest("table")?.contains(cell)) toggleTime(Number(cell.dataset.timeSlot), drag.chosen);
              }}
              onLostPointerCapture={() => { dragging.current = null; }}
              onClick={event => { if (event.detail === 0) toggleTime(slot); }}>{checked ? "선택" : ""}</button></td>;
          })}</tr>)}
        </tbody></table></div><div className={styles.multiActions}><button type="button" disabled={!timeDraft.length} onClick={() => apply({ times: [...timeDraft].sort((a, b) => a - b) })}>적용</button><button type="button" onClick={() => apply({ times: [] })}>시간 조건 해제</button></div>
      </>}
    </div>}
    <p className={styles.catalogMeta}>{semesterLabel(semester)} · {checkingDelayed ? "학교 확인 지연 · 표시 자료 기준" : catalogStatus[results.freshness.status]} {koreaTime.format(new Date(results.freshness.checkedAt))} <a href={semester.sourceUrl} target="_blank" rel="noreferrer">학교 원문</a></p>
    <p role="status">{state === "loading" ? "강좌를 찾고 있습니다…" : state === "error" ? "검색 결과를 불러오지 못했습니다." : `${results.total.toLocaleString("ko")}개 강좌 검색됨`}</p>
    {state !== "loading" && (state === "error" || results.freshness.status !== "fresh") && <button type="button" onClick={() => setAttempt(value => value + 1)}>검색 다시 시도</button>}
    {state === "ready" && results.total === 0 && <p className={styles.empty}>검색한 강좌가 없습니다. 검색어를 바꾸거나 조건을 초기화해보세요.</p>}
    {state !== "error" && <ul className={styles.mobileCourses} aria-label="강좌 검색 결과" aria-busy={state === "loading"}>
      {results.courses.map(course => {
        const added = selectedCodes.includes(course.code), conflict = !added && selected.some(item => overlaps(course, item));
        return <li key={course.code}><article><div className={styles.courseMain}><h3>{course.name}</h3><p>{course.instructor || "담당교수 미정"} · {course.credits}학점</p><p>{course.rawTime || "시간 미정"}</p>{conflict && <p className={styles.warning}>담은 수업과 시간 겹침</p>}</div>
          <button type="button" disabled={added || selectedCodes.length >= 40 || busy || state !== "ready"} aria-label={course.name + " " + course.code + (added ? " 담김" : " 담기")} onClick={() => add(course)}>{added ? "담김" : "담기"}</button>
          <details><summary>분반·강의실·수강 정보</summary><dl><dt>교과목번호</dt><dd>{course.code}</dd><dt>학과·구분</dt><dd>{course.department} · {course.category}</dd><dt>강의실</dt><dd>{course.location || "미정"}</dd><dt>수강신청 / 정원</dt><dd>{course.enrolled ?? "미제공"} / {course.capacity ?? "미제공"}</dd>{course.notes && <><dt>비고</dt><dd>{course.notes}</dd></>}</dl></details>
        </article></li>;
      })}
    </ul>}
    {state !== "error" && <div className={styles.courseTableScroll} role="region" aria-label="강좌 검색 결과. 좌우로 스크롤할 수 있습니다." tabIndex={0} aria-busy={state === "loading"}>
      <table className={styles.courseTable}><caption>강좌 검색 결과</caption><thead><tr>{["학년", "구분", "교과목번호", "교과목명", "담당교수", "강의시간", "강의실", "학점", "강의", "실습", "수강신청", "정원", "비고", "시간표"].map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead>
        <tbody>{results.courses.map(course => {
          const added = selectedCodes.includes(course.code), conflict = selected.some(item => overlaps(course, item));
          return <tr key={course.code}><td>{course.grade && course.grade !== "*" ? course.grade : "기타"}</td><td>{course.category}</td><td>{course.code}</td><td className={styles.courseName}><strong>{course.name}</strong><span>{course.department}</span>{!added && conflict && <span className={styles.warning}>담은 수업과 시간 겹침</span>}</td><td>{course.instructor || "미정"}</td><td>{course.rawTime || "시간 미정"}</td><td>{course.location || "미정"}</td><td>{course.credits}</td><td>{course.lectureHours ?? "—"}</td><td>{course.practiceHours ?? "—"}</td><td>{course.enrolled ?? "—"}</td><td>{course.capacity ?? "—"}</td><td>{course.notes}</td><td><button type="button" disabled={added || selectedCodes.length >= 40 || busy || state !== "ready"} aria-label={`${course.name} ${course.code} ${added ? "담김" : "담기"}`} onClick={() => add(course)}>{added ? "담김" : "담기"}</button></td></tr>;
        })}</tbody>
      </table>
    </div>}
    {selectedCodes.length >= 40 && <p role="status">한 학기에 최대 40개 강좌를 담을 수 있습니다.</p>}
    <nav className={styles.pagination} aria-label="강좌 검색 페이지"><button type="button" disabled={page <= 1 || state !== "ready"} onClick={() => setPage(page - 1)}>이전</button><span>{page}페이지</span><button type="button" disabled={!results.hasMore || state !== "ready"} onClick={() => setPage(page + 1)}>다음</button></nav>
  </section>;
}
