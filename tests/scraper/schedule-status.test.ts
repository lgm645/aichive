import assert from "node:assert/strict";
import test from "node:test";
import { inspectNoticeSchedule, scheduleReport } from "../../scripts/notice-schedule-status";

const now=Date.parse("2026-11-07T14:00:00Z");
const run=(id:number,created:string,extra:Record<string,unknown>={})=>({id,created_at:created,
  updated_at:created,run_started_at:created,event:"schedule",status:"completed",conclusion:"success",...extra});

test("schedule gaps distinguish failed/missing runs from manual diagnostics and running work",()=>{
  const report=scheduleReport({state:"active"},{workflow_runs:[
    run(4,"2026-11-07T13:55:00Z",{event:"workflow_dispatch"}),
    run(3,"2026-11-07T08:00:00Z",{conclusion:"failure"}),
    run(2,"2026-11-07T02:00:00Z"),run(1,"2026-11-06T20:00:00Z"),
  ]},now);
  assert.equal(report.latest_schedule?.id,3);assert.equal(report.latest_schedule?.conclusion,"failure");
  assert.equal(report.no_recent_schedule,true);assert.equal(report.max_generation_gap_hours,6);
  assert.equal(report.manual_mode_unverified,1);
  const running=scheduleReport({state:"active"},{workflow_runs:[run(5,"2026-11-07T13:30:00Z",
    {status:"in_progress",conclusion:null})]},now);
  assert.equal(running.no_recent_schedule,false);assert.equal(running.latest_schedule?.status,"in_progress");
  const empty=scheduleReport({state:"disabled_manually"},{workflow_runs:[]},now);
  assert.equal(empty.latest_schedule,null);assert.equal(empty.workflow_state,"disabled_manually");
});

test("read-only inspector uses only fixed GET routes and never prints foreign error text",async()=>{
  const paths:string[]=[],output:string[]=[];const original=console.log,error=console.error;
  console.log=(s)=>{output.push(String(s));};console.error=(s)=>{output.push(String(s));};
  try{
    assert.equal(await inspectNoticeSchedule({now:()=>now,read:async path=>{
      paths.push(path);return path.includes("/runs?")?{workflow_runs:[]}:{state:"active"};
    }}),0);
    assert.equal(paths.length,2);assert.ok(paths.every(p=>p.startsWith("repos/lgm645/aichive/actions/workflows/notice-hourly.yml")));
    assert.equal(await inspectNoticeSchedule({now:()=>now,read:async()=>{throw new Error("synthetic-secret");}}),1);
    assert.equal(output.join("").includes("synthetic-secret"),false);
    assert.equal(output.at(-1),"SCHEDULE_READ_FAILED");
  }finally{console.log=original;console.error=error;}
});
