import assert from "node:assert/strict";
import test from "node:test";
import { collectionDue, writeCollectionDue, type DueIO } from "../../scripts/notice-collection-due";

const now = Date.parse("2026-11-10T01:00:00Z");
const step = (minutes: number, conclusion: string = "success") => ({ name: "Collect approved notice list pages",
  started_at: new Date(now - minutes * 60_000).toISOString(), conclusion });
function fixture(steps: unknown[], runs = [{id: 10, event: "schedule"}]) {
  const paths: string[] = [];
  const io: DueIO = { now: () => now, get: async path => {
    paths.push(path);
    return path.includes("/workflows/") ? {workflow_runs: runs} : {jobs: [{name: "collect", steps}]};
  } };
  return { io, paths };
}
test("scheduled opportunity skips a recent actual batch, including failed collections, and runs after 50 minutes", async () => {
  for (const outcome of ["success", "failure", "cancelled"]) {
    for (const age of [0, 30, 49, 50, 65]) {
      const f = fixture([step(age, outcome)]);
      assert.equal(await collectionDue("20", f.io), age >= 50);
      assert.equal(f.paths.length, 2);
      assert.ok(f.paths.every(path => path.startsWith("repos/lgm645/aichive/actions/")));
    }
  }
});
test("deferred success, readiness and network diagnostics do not pretend a collection occurred", async () => {
  for (const steps of [[], [step(10, "skipped")], [{name: "Check recent actual scheduled collection",started_at:new Date(now).toISOString(),conclusion:"success"}]]) {
    const f = fixture(steps);
    assert.equal(await collectionDue("20", f.io), true);
  }
  const f = fixture([step(10)], [{id:20,event:"schedule"},{id:19,event:"workflow_dispatch"}]);
  assert.equal(await collectionDue("20", f.io), true);
  assert.equal(f.paths.length, 1);
});
test("due guard remains bounded and inspects older real attempts behind deferred workflows", async () => {
  const f = fixture([], Array.from({length:30}, (_,i) => ({id:100-i,event:"schedule"})));
  assert.equal(await collectionDue("200", f.io), true);
  assert.equal(f.paths.length, 11);
  const mixed = fixture([], [{id:11,event:"schedule"},{id:10,event:"schedule"}]);
  const get = mixed.io.get;
  mixed.io.get = async path => path.includes("/runs/10/") ? {jobs:[{name:"collect",steps:[step(20)]}]} : get(path);
  assert.equal(await collectionDue("20", mixed.io), false);
});
test("invalid context, malformed API data, future timestamps and read failures stop the due guard", async () => {
  const f = fixture([]);
  await assert.rejects(collectionDue("../secrets", f.io), /CONTEXT_INVALID/);
  assert.equal(f.paths.length, 0);
  for (const response of [{}, {workflow_runs:[{id:"../secrets",event:"schedule"}]}, {workflow_runs:null}]) {
    await assert.rejects(collectionDue("20", {now:()=>now,get:async()=>response}), /RESPONSE_INVALID/);
  }
  for (const jobs of [undefined, [{name:"collect"}], [{name:"collect",steps:[{...step(0),started_at:"invalid"}]}],
    [{name:"collect",steps:[{...step(0),started_at:new Date(now+600000).toISOString()}]}]]) {
    const f = fixture([]), get = f.io.get;
    f.io.get = async path => path.includes("/workflows/") ? get(path) : {jobs};
    await assert.rejects(collectionDue("20", f.io), /RESPONSE_INVALID/);
  }
  await assert.rejects(collectionDue("20", {now:()=>now,get:async()=>{throw Error("synthetic-api-secret");}}));
  let calls = 0;
  await assert.rejects(writeCollectionDue({GITHUB_REPOSITORY:"other/repo",GITHUB_EVENT_NAME:"schedule"},
    async()=>{calls++;return new Response();}), /CONTEXT_INVALID/);
  assert.equal(calls, 0);
});
