"use client";

import { FieldError } from "../../ui/form-feedback";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { categories } from "../../qna/public";
import { TimetableAttachments, TimetableWorkspace, type TimetableEditorData } from "../../timetable/client";
import type { TimetableAppearance } from "../../timetable/appearance";
import { preparedAttachmentValue, type PreparedTimetableAttachment } from "../../timetable/attachments-public";
import type { NamedTimetable, Semester } from "../../timetable/public";
import { Message } from "./shared";
import styles from "./qna.module.css";
import { readDraft, writeDraft, removeDraft } from "../../ui/draft-store";
import { useUnsavedChanges } from "../../ui/use-unsaved";
import { isQuestionDraft, type QuestionDraft } from "./question-draft";
import { FormFeedbackProvider, FieldErrorSummary, useFormFeedback } from "../../ui/form-feedback";
import { useListContext } from "../../ui/navigation-context";
import { withListContext } from "../../ui/list-context";
import { DraftSessionNotice, useDraftSession } from "../../ui/use-draft-session";

export function QuestionComposer({ titleMax, bodyMax, initialSemester, draftScope }: { titleMax: number; bodyMax: number; initialSemester: Semester; draftScope?: string }) {
  const session = useDraftSession(draftScope);
  const formReference=useRef<HTMLFormElement>(null),fields=useFormFeedback(formReference),listReturn=useListContext();
  const [title, setTitle] = useState(""), [body, setBody] = useState(""), [category, setCategory] = useState("");
  const [attachments, setAttachments] = useState<PreparedTimetableAttachment[]>([]);
  const [open, setOpen] = useState(false), [editorData, setEditorData] = useState<TimetableEditorData | null>(null);
  const [editorDirty, setEditorDirty] = useState(false), [editorBusy, setEditorBusy] = useState(false), [discard, setDiscard] = useState(false);
  const [publishing, setPublishing] = useState(false), [preparing, setPreparing] = useState(false), [message, setMessage] = useState("");
  const dialog = useRef<HTMLDialogElement>(null), opener = useRef<HTMLButtonElement>(null), feedbackBox = useRef<HTMLDivElement>(null), publishingLock = useRef(false), openedBefore = useRef(false);
  const [recoverable, setRecoverable] = useState<QuestionDraft | null>(null), [draftReady, setDraftReady] = useState(false);
  const dirty = !!(title || body || category || attachments.length);
  const editLocked = publishing || recoverable !== null || session.ended;
  const navigationPrompt = useUnsavedChanges((dirty || editorDirty) && !publishing && !session.ended);
  useEffect(() => { if (message) feedbackBox.current?.focus(); }, [message]);
  useEffect(() => {
    const draft = draftScope ? readDraft("question", draftScope, isQuestionDraft) : null;
    setRecoverable(draft); setDraftReady(!draft);
  }, [draftScope]);
  useEffect(() => {
    if (!draftScope || !draftReady || publishing || !session.check()) return;
    if (dirty) writeDraft("question", draftScope, { title, body, category, attachments });
    else removeDraft("question", draftScope);
  }, [draftScope, draftReady, publishing, dirty, title, body, category, attachments, session.check]);
  function recover(restore: boolean) {
    if (!session.check()) return;
    const draft = restore && draftScope ? readDraft("question", draftScope, isQuestionDraft) : null;
    if (draft) {
      setTitle(draft.title.slice(0, titleMax)); setBody(draft.body.slice(0, bodyMax)); setCategory(draft.category);
      setAttachments(draft.attachments.map(preparedAttachmentValue).filter(item => Date.parse(item.expires_at) > Date.now()));
    } else if (!restore && draftScope) removeDraft("question", draftScope);
    setRecoverable(null); setDraftReady(true);
    requestAnimationFrame(() => formReference.current?.querySelector<HTMLElement>("select[name=category]")?.focus());
  }
  useEffect(() => { if (open) { dialog.current?.showModal(); openedBefore.current = true; } else if (openedBefore.current) opener.current?.focus(); }, [open]);
  function close() { if (editorBusy || preparing) return; if (editorDirty) setDiscard(true); else setOpen(false); }
  async function show() {
    if (!session.check() || preparing || attachments.length >= 3) return;
    setPreparing(true); setMessage("");
    try {
      const { year, term } = editorData?.semester ?? initialSemester;
      const response = await fetch(`/timetable/api?workspace=1&year=${year}&term=${term}`, { cache: "no-store", signal: AbortSignal.timeout(30000) });
      if (!response.ok) throw new Error();
      const data = await response.json() as TimetableEditorData;
      if (!session.check()) return;
      if (data.accountState !== "ready") throw new Error();
      setEditorData(data); setEditorDirty(false); setEditorBusy(false); setDiscard(false); setOpen(true);
    } catch { setMessage("unavailable"); }
    finally { setPreparing(false); }
  }
  async function attach(saved: NamedTimetable, appearance: TimetableAppearance) {
    if (!session.check()) return;
    if (attachments.length >= 3) throw new Error();
    setPreparing(true);
    try {
      const response = await fetch("/timetable/api", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ operation: "attach", id: saved.id, version: saved.version, appearance }), signal: AbortSignal.timeout(30000) });
      if (!response.ok) throw new Error();
      const value = preparedAttachmentValue(await response.json());
      if (!session.check()) return;
      setAttachments(current => current.some(item => item.id === value.id) ? current : [...current, value].slice(0, 3));
      setOpen(false);
    } finally { setPreparing(false); }
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session.check() || publishingLock.current || recoverable || preparing || open) return;
    if(!fields.validate()){setMessage("invalid_input");return;}
    const values = new URLSearchParams();
    for (const [key, value] of new FormData(event.currentTarget)) if (typeof value === "string") values.append(key, value);
    publishingLock.current = true; setPublishing(true); setMessage("");
    try {
      const response = await fetch(withListContext("/qna/actions",listReturn), { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: values, signal: AbortSignal.timeout(30000) });
      const destination = new URL(response.url);
      if (!session.check()) return;
      if (response.ok && destination.origin === location.origin && /^\/qna\/[0-9a-f-]{36}$/i.test(destination.pathname) && destination.searchParams.get("message") === "question_created") {
        if (draftScope) removeDraft("question", draftScope);
        location.assign(destination.href); return;
      }
      setMessage(destination.searchParams.get("message") || "unavailable");
    } catch { setMessage("unavailable"); }
    publishingLock.current = false; setPublishing(false);
  }
  if (session.ended) return <DraftSessionNotice />;
  return <FormFeedbackProvider value={fields.context}>
    {navigationPrompt}
    {recoverable && <section className="formFeedback" aria-label="질문 초안 복원"><h2>작성하던 질문이 있습니다</h2><p>이 탭에서 1시간 동안 보관한 초안입니다. 이어 쓰거나 새로 시작할지 선택하면 입력할 수 있습니다. 만료된 시간표 첨부는 다시 선택해야 합니다.</p><button type="button" onClick={() => recover(true)}>초안 이어 쓰기</button><button type="button" data-variant="secondary" onClick={() => recover(false)}>초안 버리고 새로 쓰기</button></section>}
    <div id={fields.summaryId} ref={feedbackBox} tabIndex={-1}><Message code={message} /><FieldErrorSummary/></div>
    <form ref={formReference} method="post" action={withListContext("/qna/actions",listReturn)} onSubmit={submit} onInvalidCapture={event=>{fields.invalid(event);setMessage("invalid_input");}} onInputCapture={fields.input} aria-busy={publishing} className={`${styles.form} ${styles.panel}`}>
      <input type="hidden" name="operation" value="question" /><input type="hidden" name="timetable_ids" value={JSON.stringify(attachments.map(item => item.id))} />
      <label>카테고리<select name="category" required value={category} disabled={editLocked} onChange={event => setCategory(event.target.value)}><option value="" disabled>선택해주세요</option>{Object.entries(categories).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><FieldError name="category"/></label>
      <label>제목<input name="title" required maxLength={titleMax} value={title} disabled={editLocked} onChange={event => setTitle(event.target.value)} placeholder="무엇이 궁금한가요?" /><FieldError name="title"/><small className={styles.muted}>최대 {titleMax}자</small></label>
      <label>본문<textarea name="body" required maxLength={bodyMax} rows={12} value={body} disabled={editLocked} onChange={event => setBody(event.target.value)} /><FieldError name="body"/><small className={styles.muted}>최대 {bodyMax}자. 입력한 글은 일반 텍스트로 표시됩니다.</small></label>
      <section aria-label="시간표 첨부"><div className={styles.actions}><strong>시간표 {attachments.length}/3개</strong><button ref={opener} type="button" disabled={editLocked || preparing || attachments.length >= 3} onClick={show}>{preparing ? "불러오는 중…" : "시간표 만들기·불러와 첨부"}</button></div>
        <p className={styles.muted}>저장된 시간표를 고르거나 새로 만들어 첨부할 수 있습니다. 첨부한 사본은 질문과 함께 공개되며, 원본을 바꿔도 그대로 유지됩니다.</p>
        <TimetableAttachments attachments={attachments} disabled={editLocked} onRemove={id => setAttachments(current => current.filter(item => item.id !== id))} />
      </section>
      <p className={styles.muted}>질문과 수정 전 내용은 공개 기록으로 보존됩니다. 첫 답변이 등록되면 질문을 수정하거나 직접 삭제할 수 없습니다. 개인정보를 적지 않도록 확인해주세요.</p>
      <button type="submit" disabled={editLocked || preparing}>{publishing ? "등록 중…" : "질문 등록"}</button>
    </form>
    <p className="formStatus" role="status" aria-atomic="true">{publishing ? "질문을 등록하고 있습니다. 응답을 기다려 주세요." : ""}</p>
    {open && editorData && <dialog ref={dialog} className={styles.timetableDialog} aria-label="질문에 첨부할 시간표" onCancel={event => { event.preventDefault(); close(); }}>
      <div className={styles.timetableDialogHeader}><strong>질문에 첨부할 시간표</strong><button type="button" disabled={editorBusy || preparing} onClick={close}>닫기</button></div>
      {discard && <div role="alert" className={styles.message}>저장하지 않은 시간표 편집을 취소할까요? 질문 내용은 유지됩니다. <button type="button" onClick={() => setOpen(false)}>편집 취소하고 닫기</button><button type="button" onClick={() => setDiscard(false)}>계속 편집</button></div>}
      <TimetableWorkspace initialData={editorData} embedded onAttach={attach} onDirtyChange={setEditorDirty} onBusyChange={setEditorBusy} />
    </dialog>}
  </FormFeedbackProvider>;
}
