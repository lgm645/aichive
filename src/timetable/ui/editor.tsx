"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { courseCodes, overlaps, semesterKey, semesterLabel, timetableName, type Course, type NamedTimetable } from "../public";
import type { LiveCourseResults, TimetableEditorData } from "../contracts";
import { CourseSearch } from "./course-search";
import { WeeklyView } from "./weekly-view";
import { defaultAppearance, type TimetableAppearance } from "../appearance";
import styles from "./timetable.module.css";
import { readDraft, writeDraft, removeDraft } from "../../ui/draft-store";
import { useUnsavedChanges } from "../../ui/use-unsaved";
import { isTimetableDraft, type TimetableDraft } from "../drafts";
import { snapshotCourse } from "../attachments-public";
import { DraftSessionNotice, useDraftSession } from "../../ui/use-draft-session";

const errors: Record<string, string> = { conflict: "다른 창에서 시간표가 바뀌었습니다. 편집한 내용을 확인하고 다시 불러와주세요.", duplicate_name: "같은 이름의 시간표가 있습니다. 다른 이름을 입력해주세요.", limit: "한 학기에 시간표를 최대 20개 저장할 수 있습니다.", not_found: "시간표가 삭제됐거나 찾을 수 없습니다. 목록을 다시 불러와주세요.", unauthenticated: "다시 로그인한 뒤 저장해주세요.", unavailable: "처리하지 못했습니다. 편집한 내용은 그대로 남아 있습니다. 다시 시도해주세요." };
class RequestError extends Error { constructor(public code: string) { super(code); } }
async function request<T>(url: string, body?: unknown): Promise<T> {
  const response = await fetch(url, body === undefined ? { cache: "no-store", signal: AbortSignal.timeout(30000) } : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(30000) });
  const value = await response.json();
  if (!response.ok) throw new RequestError(typeof value?.error === "string" ? value.error : "unavailable");
  return value as T;
}
interface WorkspaceProps { initialData: TimetableEditorData; embedded?: boolean; onAttach?: (saved: NamedTimetable, appearance: TimetableAppearance) => Promise<void>; onDirtyChange?: (dirty: boolean) => void; onBusyChange?: (busy: boolean) => void; }
export function TimetableWorkspace({ initialData, embedded, onAttach, onDirtyChange, onBusyChange }: WorkspaceProps) {
  const [data, setData] = useState(initialData), [generation, setGeneration] = useState(0);
  const [loading, setLoading] = useState(false), [error, setError] = useState(false);
  const changing = useRef(false);
  async function changeSemester(key: string) {
    const semester = data.semesters.find(item => semesterKey(item) === key);
    if (!semester || changing.current) return;
    changing.current = true; setLoading(true); setError(false);
    try {
      const next = await request<TimetableEditorData>(`/timetable/api?workspace=1&year=${semester.year}&term=${semester.term}`);
      if (next.accountState === "unavailable") throw new Error();
      setData(next); setGeneration(value => value + 1);
      if (!embedded && location.pathname === "/timetable") history.replaceState(history.state, "", `/timetable?year=${semester.year}&term=${semester.term}`);
    } catch { setError(true); }
    finally { changing.current = false; setLoading(false); }
  }
  return <div data-timetable-editor className={`${styles.shell} ${embedded ? styles.embedded : ""}`}>
    {error && <p role="alert">학기를 불러오지 못했습니다. 현재 편집 내용은 유지됩니다. 다시 학기를 선택해주세요.</p>}
    <TimetableEditor key={`${semesterKey(data.semester)}:${generation}`} data={data} embedded={embedded} externalBusy={loading} changeSemester={changeSemester} onAttach={onAttach} onDirtyChange={onDirtyChange} onBusyChange={onBusyChange} />
  </div>;
}

type Pending = { kind: "new" | "copy" | "refresh" } | { kind: "select"; id: string } | { kind: "semester"; key: string };
function TimetableEditor({ data, embedded, externalBusy, changeSemester, onAttach, onDirtyChange, onBusyChange }: {
  data: TimetableEditorData; embedded?: boolean; externalBusy: boolean; changeSemester: (key: string) => Promise<void>;
  onAttach?: (saved: NamedTimetable, appearance: TimetableAppearance) => Promise<void>; onDirtyChange?: (dirty: boolean) => void;
  onBusyChange?: (busy: boolean) => void;
}) {
  const { semester, semesters, initialResults, accountState } = data;
  const session = useDraftSession(data.draftScope);
  const [items, setItems] = useState(data.initialTimetables), [saved, setSaved] = useState(data.initialSaved);
  const [name, setName] = useState(data.initialSaved?.name ?? "새 시간표");
  const [selected, setSelected] = useState(data.initialSelected);
  const [unknownCodes, setUnknownCodes] = useState(data.initialSaved?.codes.filter(code => !data.initialSelected.some(course => course.code === code)) ?? []);
  const [touched, setTouched] = useState(false), [canSave, setCanSave] = useState(accountState === "ready");
  const [operation, setOperation] = useState<"idle" | "save" | "load" | "delete" | "attach">("idle");
  const [message, setMessage] = useState(""), [error, setError] = useState("");
  const [removedCourse, setRemovedCourse] = useState<Course | null>(null);
  const errorBox = useRef<HTMLParagraphElement>(null);
  const [searchRevision, setSearchRevision] = useState(0);
  const [pending, setPending] = useState<Pending | null>(null), [confirmDelete, setConfirmDelete] = useState(false);
  const lock = useRef(false);
  const appearance = useRef(defaultAppearance());
  const workPending = externalBusy || operation !== "idle";
  const codes = courseCodes([...selected.map(course => course.code), ...unknownCodes]);
  const dirty = saved ? JSON.stringify(codes) !== JSON.stringify(saved.codes) || name !== saved.name : touched;
  let validName = true; try { timetableName(name); } catch { validName = false; }
  const conflicting = selected.filter(course => selected.some(other => other !== course && overlaps(course, other)));
  const [recoverable, setRecoverable] = useState<{ value: TimetableDraft; scope: string } | null>(null);
  const [otherGuestDrafts, setOtherGuestDrafts] = useState<TimetableEditorData["semesters"]>([]);
  const [draftReady, setDraftReady] = useState(false);
  const busy = workPending || recoverable !== null || session.ended;
  const draftKind = "timetable:" + semesterKey(semester), draftScope = data.draftScope;
  const navigationPrompt = useUnsavedChanges(dirty && !embedded && operation === "idle" && !session.ended);
  useEffect(() => { if (error) errorBox.current?.focus(); }, [error]);
  useEffect(() => {
    const own = draftScope ? readDraft(draftKind, draftScope, isTimetableDraft) : null;
    const guest = !own && draftScope && draftScope !== "guest" ? readDraft(draftKind, "guest", isTimetableDraft) : null;
    setRecoverable(own ? { value: own, scope: draftScope! } : guest ? { value: guest, scope: "guest" } : null);
    setDraftReady(!own && !guest);
    setOtherGuestDrafts(!embedded && draftScope && draftScope !== "guest" ? semesters.filter(item => {
      const kind = "timetable:" + semesterKey(item);
      return kind !== draftKind && readDraft(kind, "guest", isTimetableDraft);
    }) : []);
  }, [draftKind, draftScope, embedded, semesters]);
  useEffect(() => {
    if (!draftScope || !draftReady || !session.check()) return;
    if (dirty) writeDraft(draftKind, draftScope, { name, selected: selected.map(snapshotCourse), unknownCodes });
    else removeDraft(draftKind, draftScope);
  }, [draftKind, draftScope, draftReady, dirty, name, selected, unknownCodes, session.check]);
  function recover(restore: boolean) {
    if (!session.check() || !recoverable) return;
    const draft = restore ? readDraft(draftKind, recoverable.scope, isTimetableDraft) : null;
    if (draft) {
      setRemovedCourse(null);
      setSaved(null); setName(items.some(item => item.name === draft.name) ? uniqueName(draft.name + " 복원본") : draft.name);
      setSelected(draft.selected.map(snapshotCourse)); setUnknownCodes(draft.unknownCodes); setTouched(true);
      setMessage("초안을 새 시간표로 복원했습니다. 저장된 시간표는 변경하지 않았습니다.");
    }
    removeDraft(draftKind, recoverable.scope); setRecoverable(null); setDraftReady(true);
  }
  const Heading = embedded ? "h2" : "h1";

  useEffect(() => { onDirtyChange?.(dirty); }, [dirty, onDirtyChange]);
  useEffect(() => { onBusyChange?.(workPending); }, [workPending, onBusyChange]);
  function report(reason: unknown) { setError(reason instanceof RequestError ? errors[reason.code] ?? errors.unavailable : errors.unavailable); }
  function updateUrl(value: NamedTimetable | null) {
    if (!embedded && location.pathname === "/timetable") {
      const url = new URL(location.href); url.searchParams.set("year", String(semester.year)); url.searchParams.set("term", semester.term);
      if (value) url.searchParams.set("id", value.id); else url.searchParams.delete("id");
      history.replaceState(history.state, "", url.pathname + url.search + url.hash);
    }
  }
  function uniqueName(prefix: string) {
    const base = Array.from(prefix).slice(0, 32).join(""); let candidate = base;
    for (let index = 2; items.some(item => item.name === candidate); index++) candidate = `${base} ${index}`;
    return candidate;
  }
  function install(value: NamedTimetable & { courses: Course[] }) {
    setRemovedCourse(null);
    setSaved(value); setName(value.name); setSelected(value.courses);
    setUnknownCodes(value.codes.filter(code => !value.courses.some(course => course.code === code)));
    setTouched(false); setCanSave(true); setMessage(""); setConfirmDelete(false);
    setSearchRevision(revision => revision + 1);
    updateUrl(value);
  }
  function updateSelection(result: LiveCourseResults, requested: string[]) {
    if (lock.current || externalBusy) return;
    const returned = new Map(result.selectedCourses.map(course => [course.code, course]));
    const removeMissing = result.authoritativeSelection && result.freshness.status === "fresh";
    const next = selected.flatMap(course => {
      const updated = returned.get(course.code);
      if (updated) return [updated];
      return removeMissing && requested.includes(course.code) ? [] : [course];
    });
    const missing = selected.filter(course => removeMissing && requested.includes(course.code) && !returned.has(course.code));
    for (const code of unknownCodes) {
      const resolved = returned.get(code);
      if (resolved) next.push(resolved);
    }
    setSelected(next);
    setUnknownCodes([...unknownCodes.filter(code => !returned.has(code)), ...missing.map(course => course.code)]);
  }
  function newDraft(copy = false) {
    setRemovedCourse(null);
    setName(uniqueName(copy ? `${name} 복사본` : "새 시간표")); setSaved(null); setTouched(copy);
    if (!copy) { setSelected([]); setUnknownCodes([]); }
    setError(""); setMessage(""); setConfirmDelete(false);
    updateUrl(null);
  }
  async function run(action: Pending) {
    if (!session.check()) return;
    setPending(null); setError("");
    if (action.kind === "new" || action.kind === "copy") { newDraft(action.kind === "copy"); return; }
    if (action.kind === "semester") { await changeSemester(action.key); return; }
    if (lock.current || externalBusy) return;
    lock.current = true; setOperation("load");
    try {
      if (action.kind === "select") install(await request<NamedTimetable & { courses: Course[] }>(`/timetable/api?id=${encodeURIComponent(action.id)}`));
      else {
        const fresh = await request<TimetableEditorData>(`/timetable/api?workspace=1&year=${semester.year}&term=${semester.term}`);
        if (fresh.accountState !== "ready") throw new Error();
        setItems(fresh.initialTimetables); setCanSave(true);
        if (saved && fresh.initialTimetables.some(item => item.id === saved.id)) install(await request<NamedTimetable & { courses: Course[] }>(`/timetable/api?id=${saved.id}`));
        else if (fresh.initialSaved) install({ ...fresh.initialSaved, courses: fresh.initialSelected });
        else { newDraft(); setSearchRevision(revision => revision + 1); }
      }
    } catch (reason) { report(reason); }
    finally { lock.current = false; setOperation("idle"); }
  }
  function ask(action: Pending) { if (busy) return; if (dirty) setPending(action); else void run(action); }
  async function save(): Promise<NamedTimetable | null> {
    if (!session.check() || lock.current || externalBusy || !canSave || !validName) return null;
    lock.current = true; setOperation("save"); setError("");
    try {
      const value = await request<NamedTimetable>("/timetable/api", { operation: "save", id: saved?.id ?? null, year: semester.year, term: semester.term, name, codes, version: saved?.version ?? 0 });
      if (!session.check()) return null;
      setSaved(value); setName(value.name); setTouched(false); setMessage("시간표를 저장했습니다.");
      updateUrl(value);
      setItems(current => current.some(item => item.id === value.id) ? current.map(item => item.id === value.id ? value : item) : [...current, value]);
      return value;
    } catch (reason) { report(reason); return null; }
    finally { lock.current = false; setOperation("idle"); }
  }
  async function remove() {
    if (!session.check() || !saved || lock.current || externalBusy) return;
    lock.current = true; setOperation("delete"); setError("");
    try {
      await request("/timetable/api", { operation: "delete", id: saved.id, version: saved.version });
      if (!session.check()) return;
      setItems(current => current.filter(item => item.id !== saved.id)); newDraft(); setMessage("시간표를 삭제했습니다.");
    } catch (reason) { report(reason); }
    finally { lock.current = false; setOperation("idle"); }
  }
  async function attach() {
    if (!session.check() || !onAttach || busy || lock.current) return;
    const frozenAppearance = { ...appearance.current, fields: [...appearance.current.fields] };
    const value = dirty || !saved ? await save() : saved;
    if (!session.check() || !value) return;
    lock.current = true; setOperation("attach"); setError("");
    try { await onAttach(value, frozenAppearance); } catch (reason) { report(reason); }
    finally { lock.current = false; setOperation("idle"); }
  }

  if (session.ended) return <DraftSessionNotice />;
  return <>
    {recoverable && <section className={styles.notice} aria-label="시간표 초안 복원"><h2>작성하던 시간표가 있습니다</h2><p>{recoverable.scope === "guest" && draftScope !== "guest" ? "로그인 전에 담은 과목을 이어서 편집할 수 있습니다. " : ""}이 탭에서 1시간 동안 보관합니다. 복원하거나 초안을 버린 뒤 편집할 수 있습니다.</p><button type="button" onClick={() => recover(true)}>초안 이어서 편집</button><button type="button" onClick={() => recover(false)}>초안 버리기</button></section>}
    {otherGuestDrafts.length > 0 && <section className={styles.notice} aria-label="다른 학기 시간표 초안"><h2>로그인 전에 작성한 시간표가 있습니다</h2><p>학기를 열면 해당 초안을 복원할 수 있습니다.</p>{otherGuestDrafts.map(item => <button type="button" key={semesterKey(item)} disabled={busy} onClick={() => ask({ kind: "semester", key: semesterKey(item) })}>{semesterLabel(item)} 초안 확인</button>)}</section>}
    <div className={styles.titleRow}><div><Heading>{embedded ? "시간표 만들기·불러오기" : "시간표"}</Heading><p>내 분반을 찾아 담고, 이름별로 시간표를 저장하세요.</p></div>
      <label className={styles.semester}>학기<select value={semesterKey(semester)} disabled={busy} onChange={event => ask({ kind: "semester", key: event.target.value })}>{semesters.map(item => <option key={semesterKey(item)} value={semesterKey(item)}>{semesterLabel(item)}</option>)}</select></label>
    </div>
    <nav className={styles.workspaceNav} aria-label="시간표 작업"><a href="#course-search-title">과목 찾기</a><a href="#my-timetable-title">내 시간표 {codes.length}과목 · {selected.reduce((sum, course) => sum + course.credits, 0)}학점</a></nav>
    <p role="status" aria-atomic="true">{message}</p>
    {removedCourse&&!codes.includes(removedCourse.code)&&codes.length<40&&<button type="button" disabled={busy} onClick={() => { setSelected(current=>[...current,removedCourse]);setTouched(true);setMessage(removedCourse.name+" 과목을 다시 담았습니다.");setRemovedCourse(null); }}>방금 뺀 {removedCourse.name} 다시 담기</button>}
    {navigationPrompt}
    <CourseSearch key={semesterKey(semester)} semester={semester} initialResults={initialResults} selected={selected} selectedCodes={codes} busy={busy} searchRevision={searchRevision} persistSearch={!embedded} updateSelection={updateSelection} add={course => { setSelected(current => current.some(item => item.code === course.code) || current.length + unknownCodes.length >= 40 ? current : [...current, course]); setTouched(true); setMessage(course.name + " 과목을 담았습니다."); }} />
    <div className={styles.library}>
      <label>저장된 시간표<select value={saved?.id ?? ""} disabled={busy} onChange={event => ask(event.target.value ? { kind: "select", id: event.target.value } : { kind: "new" })}><option value="">새 시간표</option>{items.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      <div className={styles.libraryActions}><button type="button" disabled={busy || !canSave || items.length >= 20} onClick={() => ask({ kind: "new" })}>새 시간표</button><button type="button" disabled={busy || !canSave || items.length >= 20} onClick={() => ask({ kind: "copy" })}>복사</button><button type="button" disabled={busy || accountState === "guest"} onClick={() => ask({ kind: "refresh" })}>목록 새로고침</button>{saved && <button type="button" disabled={busy || !canSave} onClick={() => setConfirmDelete(true)}>삭제</button>}</div>
      <small>이 학기에 {items.length}/20개 저장됨</small>
    </div>
    {pending && <div role="alert" className={styles.notice}>저장하지 않은 변경사항이 있습니다. 편집을 취소하고 이동할까요? <button type="button" disabled={busy} onClick={() => void run(pending)}>편집 취소하고 이동</button><button type="button" onClick={() => setPending(null)}>계속 편집</button></div>}
    {confirmDelete && <div role="alert" className={styles.notice}>이 시간표를 삭제할까요? 이미 질문에 첨부한 사본은 유지됩니다. <button type="button" disabled={busy} onClick={remove}>시간표 삭제</button><button type="button" disabled={busy} onClick={() => setConfirmDelete(false)}>취소</button></div>}
    <section className={styles.planner} aria-labelledby="my-timetable-title">
      <label className={styles.timetableName}>시간표 이름<input value={name} maxLength={80} disabled={busy} onChange={event => { setName(event.target.value); setTouched(true); setMessage(""); }} /><small>최대 40자</small></label>
      {!validName && <p role="alert">시간표 이름을 1~40자로 입력해주세요.</p>}
      <div className={styles.sectionHeading}><div><h2 id="my-timetable-title">내 시간표</h2><p>{codes.length}과목 · {selected.reduce((sum, course) => sum + course.credits, 0)}학점 · 나만 보기</p></div>
        <div className={styles.libraryActions}><button type="button" onClick={() => void save()} disabled={!canSave || !validName || busy || (!!saved && !dirty) || (!saved && items.length >= 20)}>{operation === "save" ? "저장 중…" : "시간표 저장"}</button>{onAttach && <button type="button" disabled={!canSave || !validName || busy || !selected.length || !!unknownCodes.length || (!saved && items.length >= 20)} onClick={attach}>{operation === "attach" ? "첨부 중…" : dirty || !saved ? "저장하고 첨부" : "이 시간표 첨부"}</button>}</div>
      </div>
      {accountState === "guest" && <p className={styles.notice}>과목을 담아 미리 볼 수 있습니다. <Link href="/login?next=%2Ftimetable">로그인하면 내 시간표를 저장할 수 있어요.</Link></p>}
      {!canSave && accountState !== "guest" && <p role="alert">저장된 시간표를 불러오지 못했습니다. 목록 새로고침을 눌러 다시 시도해주세요.</p>}
      <p role="status" className={styles.saveStatus}>{workPending ? "처리 중…" : recoverable ? "초안 복원 선택을 기다리고 있습니다." : dirty ? "저장하지 않은 변경사항이 있습니다." : saved ? "저장된 시간표입니다." : "새 시간표를 만들고 있습니다."}</p>
      {error && <p ref={errorBox} role="alert" tabIndex={-1}>{error}</p>}
      {conflicting.length > 0 && <p role="alert" className={styles.notice}>수업시간이 겹칩니다. {conflicting.map(course => course.name).join(", ")}</p>}
      {!codes.length && <p className={styles.empty}>위 강좌 목록에서 수업을 담으면 여기에 시간표가 만들어집니다.</p>}
      <details className={styles.weekDisclosure}><summary>주간 시간표 보기 · {codes.length}과목</summary><WeeklyView courses={selected} onAppearanceChange={value => { appearance.current = value; }} /></details>
      <ul className={styles.selected} aria-label="담은 과목">{selected.map(course => <li key={course.code}><div><strong>{course.name}</strong><span>{course.code} · {course.instructor || "담당교수 미정"} · {course.credits}학점</span><span>{course.rawTime || "시간 미정"}{course.location && ` · ${course.location}`}</span></div><button type="button" disabled={busy} aria-label={`${course.name} ${course.code} 빼기`} onClick={() => { setRemovedCourse(course); setSelected(current => current.filter(item => item.code !== course.code)); setTouched(true); setMessage(course.name + " 과목을 뺐습니다."); }}>빼기</button></li>)}
        {unknownCodes.map(code => <li key={code}><div><strong>{code}</strong><span>현재 과목 목록에서 정보를 찾을 수 없습니다.</span></div><button type="button" disabled={busy} onClick={() => { setUnknownCodes(current => current.filter(item => item !== code)); setTouched(true); }}>빼기</button></li>)}
      </ul>
    </section>

  </>;
}
