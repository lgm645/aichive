import type { Course, Meeting } from "./public";

export interface PositionedMeeting extends Meeting { course: Course; lane: number; lanes: number; }
export function dayMeetings(courses: Course[], day: number): PositionedMeeting[] {
  const meetings = courses.flatMap(course => course.meetings.filter(meeting => meeting.day === day).map(meeting => ({ ...meeting, course, lane: 0, lanes: 1 })))
    .sort((a, b) => a.start - b.start || a.end - b.end || a.course.code.localeCompare(b.course.code));
  let group: PositionedMeeting[] = [], groupEnd = 0, laneEnds: number[] = [];
  function finishGroup() {
    for (const meeting of group) meeting.lanes = laneEnds.length;
    group = []; laneEnds = [];
  }
  for (const meeting of meetings) {
    if (meeting.start >= groupEnd) finishGroup();
    let lane = laneEnds.findIndex(end => end <= meeting.start);
    if (lane < 0) lane = laneEnds.length;
    laneEnds[lane] = meeting.end;
    meeting.lane = lane;
    group.push(meeting);
    groupEnd = Math.max(meeting.end, ...group.map(item => item.end));
  }
  finishGroup();
  return meetings;
}
