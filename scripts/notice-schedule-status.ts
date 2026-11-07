import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { resolve } from "node:path";

const execute=promisify(execFile);
const base="repos/lgm645/aichive/actions";
const workflow="notice-hourly.yml";
const allowedConclusions=new Set(["success","failure","cancelled","timed_out","skipped","neutral","action_required","stale"]);
const allowedStatuses=new Set(["queued","in_progress","completed","waiting","pending","requested"]);
const iso=(value:unknown):string|null=>typeof value==="string"&&Number.isFinite(Date.parse(value))?new Date(value).toISOString():null;
const hours=(ms:number)=>Math.round(Math.max(0,ms)/36000)/100;
type JsonObject=Record<string,unknown>;
export interface ScheduleReadIO { read(path:string):Promise<unknown>; now():number }
const defaults:ScheduleReadIO={
  read:async path=>{
    const {stdout}=await execute("gh",["api","--hostname","github.com","--method","GET",path],{timeout:20000,maxBuffer:2*1024*1024,windowsHide:true});
    return JSON.parse(stdout);
  },now:Date.now,
};

export function scheduleReport(metadata:unknown,payload:unknown,now:number) {
  if(!metadata||typeof metadata!=="object"||!payload||typeof payload!=="object"||!Number.isFinite(now))throw new Error("SCHEDULE_RESPONSE_INVALID");
  const meta=metadata as JsonObject,data=payload as JsonObject;
  if(!Array.isArray(data.workflow_runs))throw new Error("SCHEDULE_RESPONSE_INVALID");
  const runs=data.workflow_runs.slice(0,100).filter((r):r is JsonObject=>!!r&&typeof r==="object");
  const scheduled=runs.filter(r=>r.event==="schedule"&&iso(r.created_at)!==null&&
    Number.isSafeInteger(r.id)&&Number(r.id)>0).sort((a,b)=>Date.parse(String(b.created_at))-Date.parse(String(a.created_at)));
  const latest=scheduled[0],created=latest?iso(latest.created_at):null;
  const gaps=scheduled.slice(1).map((r,i)=>Date.parse(String(scheduled[i].created_at))-Date.parse(String(r.created_at)));
  const age=created?hours(now-Date.parse(created)):null;
  const success=scheduled.find(r=>r.status==="completed"&&r.conclusion==="success");
  return {
    workflow_state:["active","disabled_manually","disabled_inactivity","disabled_fork","deleted"].includes(String(meta.state))?meta.state:"unknown",
    sample_count:runs.length,scheduled_count:scheduled.length,
    manual_mode_unverified:runs.filter(r=>r.event==="workflow_dispatch").length,
    latest_schedule:latest?{id:latest.id,created_at:created,
      started_at:iso(latest.run_started_at),
      status:allowedStatuses.has(String(latest.status))?latest.status:"unknown",
      conclusion:allowedConclusions.has(String(latest.conclusion))?latest.conclusion:null,
      age_hours:age}:null,
    no_recent_schedule:age===null||age>=3,
    max_generation_gap_hours:gaps.length?hours(Math.max(...gaps)):null,
    last_workflow_success_at:success?iso(success.updated_at):null,
    limitations:["Bounded sample; does not establish enable/disable or deletion history.",
      "Manual modes are unverified and excluded from scheduled freshness.",
      "Workflow success is not proof of a source write or source freshness."],
  };
}

export async function inspectNoticeSchedule(io:ScheduleReadIO=defaults):Promise<number> {
  try {
    // Fixed read-only routes: no dispatch, rerun, credentials, source or DB access.
    const [metadata,payload]=await Promise.all([
      io.read(base+"/workflows/"+workflow),
      io.read(base+"/workflows/"+workflow+"/runs?per_page=100"),
    ]);
    console.log(JSON.stringify(scheduleReport(metadata,payload,io.now()),null,2));
    return 0;
  } catch {console.error("SCHEDULE_READ_FAILED");return 1;}
}
if(process.argv[1]&&resolve(process.argv[1])===resolve("scripts/notice-schedule-status.ts")){
  void inspectNoticeSchedule().then(code=>{process.exitCode=code;});
}
