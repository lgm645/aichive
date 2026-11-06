"use client";

import { useEffect, useState } from "react";
import { clock, type Course } from "../public";
import { dayMeetings, visibleWeekdays } from "../layout";
import { appearanceStorageKey, blockFields, courseColors, defaultAppearance, nextColorSeed, normalizeAppearance, type BlockField, type TimetableAppearance } from "../appearance";
import styles from "./timetable.module.css";

export function WeeklyView({ courses, onAppearanceChange }: { courses: Course[]; onAppearanceChange?: (appearance: TimetableAppearance) => void }) {
  const [appearance, setAppearance] = useState(defaultAppearance);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    let value = defaultAppearance();
    try {
      const stored = localStorage.getItem(appearanceStorageKey);
      value = stored ? normalizeAppearance(JSON.parse(stored)) : { ...value, colorSeed: nextColorSeed(value.colorSeed) };
    } catch { /* A blocked or damaged preference store must not block the timetable. */ }
    setAppearance(value); setLoaded(true);
  }, []);
  useEffect(() => {
    if (loaded) { try { localStorage.setItem(appearanceStorageKey, JSON.stringify(appearance)); } catch { /* Appearance still works without storage. */ } }
  }, [appearance, loaded]);
  useEffect(() => { onAppearanceChange?.(appearance); }, [appearance, onAppearanceChange]);

  function toggleField(field: BlockField) {
    setAppearance(current => {
      const fields = current.fields.includes(field) ? current.fields.filter(item => item !== field) : [...current.fields, field];
      return fields.length ? { ...current, fields } : current;
    });
  }

  return <>
    <details className={styles.appearance}><summary>시간표 표시 설정</summary>
      <p>이 브라우저에 자동 저장됩니다. 내용이 길면 블록 안에서 스크롤할 수 있습니다.</p>
      <fieldset className={styles.choiceGrid}><legend>블록에 표시할 정보</legend>{(Object.entries(blockFields) as [BlockField, string][]).map(([field, label]) =>
        <label key={field}><input type="checkbox" checked={appearance.fields.includes(field)} disabled={appearance.fields.length === 1 && appearance.fields.includes(field)} onChange={() => toggleField(field)} />{label}</label>
      )}</fieldset>
      <label className={styles.fontControl} htmlFor="timetable-font-size">글자 크기 <output htmlFor="timetable-font-size">{appearance.fontSize}px</output>
        <input id="timetable-font-size" type="range" min={10} max={20} step={1} value={appearance.fontSize} aria-valuetext={`${appearance.fontSize}픽셀`} onChange={event => setAppearance(current => ({ ...current, fontSize: Number(event.target.value) }))} />
      </label>
      <div className={styles.appearanceActions}><button type="button" onClick={() => setAppearance(current => ({ ...current, colorSeed: nextColorSeed(current.colorSeed) }))}>과목 색상 다시 섞기</button><button type="button" onClick={() => setAppearance(current => ({ ...defaultAppearance(), colorSeed: current.colorSeed }))}>표시 항목·글자 크기 초기화</button></div>
    </details>
    <WeeklyGrid courses={courses} appearance={appearance} />
  </>;
}

export function WeeklyGrid({ courses, appearance }: { courses: Course[]; appearance: TimetableAppearance }) {
  const days = visibleWeekdays(courses);
  const meetings = courses.flatMap(course => course.meetings).filter(meeting => meeting.day < days.length);
  const start = Math.min(9 * 60, ...meetings.map(meeting => Math.floor(meeting.start / 60) * 60));
  const end = Math.max(18 * 60, ...meetings.map(meeting => Math.ceil(meeting.end / 60) * 60));
  const height = (end - start) * .9;
  const colors = courseColors(courses.map(course => course.code), appearance.colorSeed);
  return <div className={styles.weekScroll} role="region" aria-label="주간 시간표. 좁은 화면에서 좌우로 스크롤할 수 있습니다." tabIndex={0}>
      <div className={styles.week} style={{ gridTemplateColumns: `3rem repeat(${days.length}, minmax(7.5rem, 1fr))` }}>
        <div aria-hidden="true"><div className={styles.dayLabel}>시간</div><div className={styles.hourRail} style={{ height }}>
          {Array.from({ length: (end - start) / 60 }, (_, index) => <span key={index} style={{ top: index * 54 }}>{clock(start + index * 60)}</span>)}
        </div></div>
        {days.map((day, index) => <section key={day} aria-label={`${day}요일`}>
          <h3 className={styles.dayLabel}>{day}</h3><div className={styles.day} style={{ height }}>
            {Array.from({ length: (end - start) / 60 }, (_, hour) => <div key={hour} className={styles.hourLine} style={{ top: hour * 54 }} />)}
            {dayMeetings(courses, index).map(meeting => {
              const color = colors.get(meeting.course.code)!;
              const values = { name: meeting.course.name, time: `${clock(meeting.start)}–${clock(meeting.end)}`, location: meeting.course.location || "강의실 미정", instructor: meeting.course.instructor || "담당교수 미정", code: meeting.course.code, credits: `${meeting.course.credits}학점` };
              return <div key={`${meeting.course.code}:${meeting.start}`} className={styles.meeting} role="group" tabIndex={0} aria-label={`${values.name} · ${day}요일 ${values.time}`} data-course-code={meeting.course.code}
                style={{ top: (meeting.start - start) * .9, height: (meeting.end - meeting.start) * .9, left: `${meeting.lane / meeting.lanes * 100}%`, width: `${100 / meeting.lanes}%`, backgroundColor: color.background, borderColor: color.border, color: color.text, fontSize: appearance.fontSize }}
                title={Object.values(values).join(" · ")}>
                {(Object.keys(blockFields) as BlockField[]).filter(field => appearance.fields.includes(field)).map(field => field === "name" ? <strong key={field}>{values[field]}</strong> : <span key={field}>{values[field]}</span>)}
              </div>;
            })}
          </div>
        </section>)}
      </div>
    </div>;
}
