"use client";
import { clock, semesterLabel } from "../public";
import { dayMeetings } from "../layout";
import type { TimetableAttachment } from "../attachments-public";
import { WeeklyGrid } from "./weekly-view";
import styles from "./timetable.module.css";

export function TimetableAttachments({ attachments, onRemove, disabled }: { attachments: TimetableAttachment[]; onRemove?: (id: string) => void; disabled?: boolean }) {
  if (!attachments.length) return null;
  return <section className={styles.attachmentList} aria-label="첨부 시간표">{attachments.map(item => <article key={item.id} className={styles.attachment}>
    <div className={styles.sectionHeading}><div><h3>{item.snapshot.name}</h3><p>{semesterLabel(item.snapshot)} · {item.snapshot.courses.length}과목 · 첨부 당시 사본</p></div>{onRemove && <button type="button" disabled={disabled} aria-label={`${item.snapshot.name} 첨부 취소`} onClick={() => onRemove(item.id)}>첨부 취소</button>}</div>
    <details><summary>시간표 미리보기</summary>
      <WeeklyGrid courses={item.snapshot.courses} appearance={item.snapshot.appearance} />
      <SundayCourses snapshot={item.snapshot} />
    </details>
  </article>)}</section>;
}

function SundayCourses({ snapshot }: { snapshot: TimetableAttachment["snapshot"] }) {
  const meetings = dayMeetings(snapshot.courses, 6);
  if (!meetings.length) return null;
  return <div>
    <p>일요일 수업</p>
    <ul>{meetings.map(({ course, start, end }) => <li key={`${course.code}:${start}`}>
      {course.name} · {clock(start)}–{clock(end)}{course.location && ` · ${course.location}`}
    </li>)}</ul>
  </div>;
}
