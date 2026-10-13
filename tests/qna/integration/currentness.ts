import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { qnaFixtures, png, jpeg } from "./fixture";
import { createQuestion, createAnswer } from "../../../src/qna/write";
import { editAnswer } from "../../../src/qna/revisions";
import { setCurrentness, myCurrentness } from "../../../src/qna/currentness";
import { answerDetail, answerRevision, answerHistory, questionDetail } from "../../../src/qna/read";
import { evidenceStorage } from "../../../src/platform/qna/evidence-storage";
import { proxyEvidence } from "./evidence-fixture";
import type { Currentness } from "../../../src/qna/public";

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
function latch() { let release!: () => void; const promise = new Promise<void>(resolve => { release = resolve; }); return { promise, release }; }
async function run() {
  const f = await qnaFixtures(), { sql, users: [a, b, u, c], anon } = f;
  const detail = async (client: typeof anon, id: string) => {
    const result = await answerDetail(client, id);
    const personal = client === anon ? undefined : await client.rpc("get_my_qna_currentness", { p_answer_ids: [id] });
    assert.ok(!personal?.error || personal.error.code === "42501");
    const state = personal?.data?.[0];
    return { ...result, my_currentness: state?.value ?? null, currentness_token: state?.token ?? null };
  };
  let groups = 0, stage = "start"; const pass = (name: string) => { groups++; console.log("PASS actual currentness: " + name); };
  const clearRate = () => sql`delete from qna_private.write_windows where account_id=any(${f.users.map(user => user.account_id)}::uuid[])`;
  const request = (answer: string, revision: string, value: Currentness | null, token: string | null = null, client = a.client) =>
    client.rpc("set_qna_currentness", { p_answer_id: answer, p_expected_revision_id: revision, p_value: value, p_expected_token: token });
  const stats = async (answer: string) => {
    const current = await detail(anon, answer);
    const stored = (await sql`select count(*) filter(where e.value='valid')::int valid,count(*) filter(where e.value='changed')::int changed,
      count(*) filter(where e.value='inaccurate')::int inaccurate
      from qna_private.currentness_state s join qna_private.currentness_events e using(answer_id,revision_id,actor_account_id,event_id)
      where s.answer_id=${answer} and s.revision_id=${current.revision_id}`)[0];
    assert.deepEqual([current.currentness.valid_count, current.currentness.changed_count, current.currentness.inaccurate_count], [stored.valid, stored.changed, stored.inaccurate]);
    return current;
  };
  try {
    await sql`update auth_private.member_verifications set state='verified',verified_cohort=26 where account_id=any(${[a.account_id, b.account_id, c.account_id]}::uuid[])`;
    const qid = await createQuestion(a.client, { title: `평가 ${f.tag}`, body: "평가 합성 질문", category: "academic" });
    const aid = await createAnswer(b.client, { question_id: qid, body: "원문 답변", answer_type: "opinion" });
    const self = await createAnswer(a.client, { question_id: qid, body: "질문자 자기 답변", answer_type: "opinion" });
    const initial = await detail(anon, aid), selfInitial = await detail(anon, self);
    stage = "eligibility/privacy";
    await sql`insert into auth_private.account_capabilities(account_id,capability) values(${u.account_id},'verification_reviewer')`;
    assert.equal((await u.client.rpc("has_verification_reviewer")).data, true);
    for (const client of [anon, u.client, b.client, f.admin]) assert.ok((await request(aid, initial.revision_id, "valid", null, client)).error);
    const definitions = await sql`select p.prosecdef,p.proconfig from pg_proc p join pg_namespace n on n.oid=p.pronamespace
      where n.nspname='public' and p.proname in ('set_qna_currentness','get_my_qna_currentness')`;
    assert.equal(definitions.length, 2); assert.ok(definitions.every(p => p.prosecdef && p.proconfig.includes('search_path=""')));
    assert.equal((await request(self, selfInitial.revision_id, "valid")).error?.code, "42501");
    for (const key of ["p_actor_account_id", "p_auth_user_id", "p_member", "p_question_id"]) assert.ok((await a.client.rpc("set_qna_currentness", {
      p_answer_id: aid, p_expected_revision_id: initial.revision_id, p_value: "valid", p_expected_token: null, [key]: c.account_id })).error);
    assert.equal((await request(randomUUID(), initial.revision_id, "valid")).error?.code, "P0002");
    for (const table of ["currentness_events", "currentness_state"]) for (const role of ["anon", "authenticated"]) {
      await assert.rejects(sql.begin(async tx => { await tx.unsafe(`set local role ${role}`); await tx`select set_config('request.jwt.claim.sub',${a.id},true)`; await tx.unsafe(`select * from qna_private.${table}`); }), e => (e as { code?: string }).code === "42501");
      const flags = (await sql`select relrowsecurity,has_table_privilege(${role},oid,'SELECT,INSERT,UPDATE,DELETE') allowed from pg_class where oid=${`qna_private.${table}`}::regclass`)[0];
      assert.equal(flags.relrowsecurity, true); assert.equal(flags.allowed, false);
      assert.ok((await a.client.schema("qna_private").from(table).select()).error);
    }
    for (const state of ["unverified", "revoked"]) {
      await sql`update auth_private.member_verifications set state=${state} where account_id=${a.account_id}`;
      assert.equal((await request(aid, initial.revision_id, "valid")).error?.code, "42501");
      await assert.rejects(setCurrentness(a.client, { question_id: qid, answer_id: aid, expected_revision_id: initial.revision_id, value: "valid", expected_token: null }), /verification_required/);
    }
    await sql`update auth_private.member_verifications set state='verified' where account_id=${a.account_id}`;
    await sql`update auth_private.operational_restrictions set restricted=true where account_id=${a.account_id}`;
    assert.equal((await request(aid, initial.revision_id, "valid")).error?.code, "42501");
    await sql`update auth_private.operational_restrictions set restricted=false where account_id=${a.account_id}`;
    await sql`update auth.users set email_confirmed_at=null where id=${u.id}`;
    assert.equal((await request(aid, initial.revision_id, "valid", null, u.client)).error?.code, "42501");
    pass("authenticated PostgREST/server eligibility, self/own-question-self/forged identity/unconfirmed denial, private schemas/RLS/grants");

    stage = "transitions/concurrency";
    assert.equal((await request(aid, initial.revision_id, null)).data, null);
    const same = await Promise.all([request(aid, initial.revision_id, "valid"), request(aid, initial.revision_id, "valid")]);
    assert.ok(same.every(r => !r.error)); assert.equal(same[0].data, same[1].data); const t1 = same[0].data as string;
    assert.deepEqual([(await stats(aid)).currentness.valid_count, (await stats(aid)).currentness.changed_count], [1, 0]);
    const rivals = await Promise.all([request(aid, initial.revision_id, "changed", t1), request(aid, initial.revision_id, null, t1)]);
    assert.equal(rivals.filter(r => !r.error).length, 1); assert.equal(rivals.filter(r => r.error?.code === "40001").length, 1);
    let mine = await detail(a.client, aid);
    const cancel = (await request(aid, initial.revision_id, null, mine.currentness_token)).data as string;
    const t2 = (await request(aid, initial.revision_id, "valid", cancel)).data as string; assert.ok(t2);
    assert.equal((await request(aid, initial.revision_id, "valid")).error?.code, "40001");
    assert.equal((await request(aid, initial.revision_id, "valid", cancel)).data, t2);
    const other = (await request(aid, initial.revision_id, "changed", null, c.client)).data as string; assert.ok(other);
    const current = await stats(aid); assert.deepEqual([current.currentness.valid_count, current.currentness.changed_count], [1, 1]);
    const guest = await detail(anon, aid); assert.equal(guest.my_currentness, null); assert.equal(guest.currentness_token, null);
    assert.equal((await detail(c.client, aid)).my_currentness, "changed");
    const safe = JSON.stringify([guest, await detail(a.client, aid), await answerHistory(anon, aid, qid)]);
    for (const user of f.users) assert.ok(!safe.includes(user.account_id) && !safe.includes(user.id) && !safe.includes(user.email));
    assert.doesNotMatch(safe, /actor_account_id|auth_user_id|previous_event_id|occurred_at/);
    for (const action of ["update qna_private.currentness_events set occurred_at=now() where answer_id=$1", "delete from qna_private.currentness_events where answer_id=$1"]) await assert.rejects(sql.unsafe(action, [aid]), e => (e as { code?: string }).code === "42501");
    pass("independent concurrent identical/rival/cancel requests, replay/ABA, one state per actor, separate authoritative counts and own-selection-only public DTOs");

    stage = "simultaneous distinct choices";
    await clearRate();
    const raceAnswer = await createAnswer(b.client, { question_id: qid, body: "동시 선택 답변", answer_type: "opinion" });
    const raceRevision = (await answerDetail(anon, raceAnswer)).revision_id;
    const distinct = await Promise.all([request(raceAnswer, raceRevision, "valid"), request(raceAnswer, raceRevision, "changed")]);
    assert.equal(distinct.filter(r => !r.error).length, 1); assert.equal(distinct.filter(r => r.error?.code === "40001").length, 1);
    const one = await stats(raceAnswer); assert.equal(one.currentness.valid_count + one.currentness.changed_count + one.currentness.inaccurate_count, 1);
    const raceMine = (await myCurrentness(a.client, [raceAnswer]))[raceAnswer];
    const none = (await request(raceAnswer, raceRevision, null, raceMine.token)).data as string;
    const separate = await Promise.all([request(raceAnswer, raceRevision, "valid", none), request(raceAnswer, raceRevision, "inaccurate", null, c.client)]);
    assert.ok(separate.every(r => !r.error));
    assert.deepEqual((({ valid_count, changed_count, inaccurate_count }) => [valid_count, changed_count, inaccurate_count])((await stats(raceAnswer)).currentness), [1, 0, 1]);
    const heldAnswer = await createAnswer(b.client, { question_id: qid, body: "잠금 동시 선택 답변", answer_type: "opinion" });
    const heldRevision = (await answerDetail(anon, heldAnswer)).revision_id, heldReady = latch(), heldRelease = latch();
    let heldToken: string;
    const held = sql.begin(async tx => {
      await tx.unsafe("set local role authenticated"); await tx`select set_config('request.jwt.claim.sub',${a.id},true)`;
      heldToken = (await tx`select public.set_qna_currentness(${heldAnswer},${heldRevision},'valid',null) token`)[0].token;
      heldReady.release(); await heldRelease.promise;
    });
    await heldReady.promise;
    const duplicate = request(heldAnswer, heldRevision, "valid").then(r => r), competitor = request(heldAnswer, heldRevision, "changed").then(r => r);
    try {
      let blocked = false;
      for (let attempt = 0; attempt < 40; attempt++) {
        blocked = (await sql`select exists(select 1 from pg_stat_activity where wait_event_type='Lock' and query like '%set_qna_currentness%' and pid<>pg_backend_pid()) blocked`)[0].blocked;
        if (blocked) break; await delay(50);
      }
      assert.equal(blocked, true, "Actual PostgreSQL lock wait required");
    } finally { heldRelease.release(); }
    await held; assert.equal((await duplicate).data, heldToken!); assert.equal((await competitor).error?.code, "40001");
    assert.equal((await stats(heldAnswer)).currentness.valid_count, 1);
    pass("simultaneous distinct choices serialize one actor, distinct actors both retain selections; held identical replay/different choice proves actual PostgreSQL Lock wait and no duplicate state");

    stage = "approved B and independence";
    await clearRate(); const dates = await createAnswer(b.client, { question_id: qid, body: "제보 시각 답변", answer_type: "opinion" });
    const dateRevision = (await answerDetail(anon, dates)).revision_id;
    const dt1 = (await request(dates, dateRevision, "changed")).data as string;
    const dt2 = (await request(dates, dateRevision, "changed", null, c.client)).data as string;
    const eventTime = async (token: string) => (await sql`select to_jsonb(e)->>'occurred_at' selected_at from qna_private.currentness_events e where state_token=${token}`)[0].selected_at;
    const at1 = await eventTime(dt1), at2 = await eventTime(dt2);
    assert.deepEqual((await answerDetail(anon, dates)).currentness, { valid_count: 0, changed_count: 2, inaccurate_count: 0,
      valid_latest_at: null, changed_latest_at: at2, inaccurate_latest_at: null, first_changed_report_at: at1, last_changed_report_at: at2 });
    const dt3 = (await request(dates, dateRevision, "inaccurate", dt2, c.client)).data as string;
    let state = (await answerDetail(anon, dates)).currentness;
    assert.deepEqual([state.changed_latest_at,state.inaccurate_latest_at], [at1,await eventTime(dt3)]);
    await request(dates,dateRevision,null,dt1); await request(dates,dateRevision,null,dt3,c.client);
    state = (await answerDetail(anon, dates)).currentness;
    assert.deepEqual([state.valid_count,state.changed_count,state.inaccurate_count,state.changed_latest_at,state.inaccurate_latest_at], [0,0,0,null,null]);
    assert.deepEqual([state.first_changed_report_at,state.last_changed_report_at],[at1,at2]);
    const helpfulToken = (await a.client.rpc("set_qna_helpfulness",{p_answer_id:dates,p_expected_revision_id:dateRevision,p_value:"helpful",p_expected_event_id:null})).data;
    const helpBefore = await sql`select * from qna_private.helpfulness_events where answer_id=${dates} order by event_id`;
    const mineDate = (await myCurrentness(a.client,[dates]))[dates];
    const dValid = (await request(dates,dateRevision,"valid",mineDate.token)).data as string;
    assert.equal((await answerDetail(anon,dates)).helpful_count,1);
    await request(dates,dateRevision,"changed",dValid);
    assert.deepEqual(await sql`select * from qna_private.helpfulness_events where answer_id=${dates} order by event_id`,helpBefore);
    assert.ok(helpfulToken);
    const aggregate = (await anon.rpc("get_public_qna_answer",{p_answer_id:dates})).data;
    assert.ok(!JSON.stringify(aggregate).includes(dt1)); assert.doesNotMatch(JSON.stringify(aggregate),/state_token|currentness_token|event_id|actor_account_id/);
    assert.equal((await anon.rpc("get_my_qna_currentness",{p_answer_ids:[dates]})).error?.code,"42501");
    for (const ids of [[dates,dates],Array(22).fill(dates),[null]]) assert.ok((await a.client.rpc("get_my_qna_currentness",{p_answer_ids:ids})).error);
    assert.equal((await request(aid,dateRevision,"changed")).error?.code,"40001");
    assert.ok((await request(dates,dateRevision,"unknown" as Currentness)).error);
    pass("all three choices; approved B exact DB active latest fallback/zero-null versus retained historical reports; bounded own-only tokens, cross-answer denial and unchanged D-11 history");

    stage = "revision policy/acceptance";
    assert.equal((await a.client.rpc("set_qna_acceptance", { p_question_id: qid, p_answer_id: aid, p_expected_event_id: null })).error, null);
    await clearRate();
    assert.equal(await editAnswer(b.client, { question_id: qid, answer_id: aid, expected_revision_id: initial.revision_id, body: "  원문 답변  ", answer_type: "opinion" }), initial.revision_id);
    assert.equal((await detail(a.client, aid)).currentness_token, t2);
    const typo = await editAnswer(b.client, { question_id: qid, answer_id: aid, expected_revision_id: initial.revision_id, body: "원문 답변.", answer_type: "opinion" });
    assert.notEqual(typo, initial.revision_id); assert.equal((await stats(aid)).currentness.valid_count, 0);
    assert.equal((await request(aid, initial.revision_id, "changed", t2)).error?.code, "40001");
    await request(aid, typo, "changed");
    const type = await editAnswer(b.client, { question_id: qid, answer_id: aid, expected_revision_id: typo, body: "원문 답변.", answer_type: "experience", experience_period: "2026년" });
    assert.equal((await stats(aid)).currentness.changed_count, 0);
    assert.deepEqual((await answerHistory(anon, aid, qid)).revisions.map(r => [r.currentness.valid_count, r.currentness.changed_count]), [[0, 0], [0, 1], [1, 1]]);
    const accepted = (await questionDetail(anon, qid)).accepted_answer!;
    assert.equal(accepted.accepted_revision_id, initial.revision_id); assert.equal(accepted.changed_since_acceptance, true);
    assert.equal((await answerRevision(anon, aid, qid, initial.revision_id)).body, "원문 답변");
    pass("approved typo/type reset, normalized no-op retention, current-only mutation, frozen prior evaluations and unchanged acceptance/exact snapshot");

    stage = "vote/edit locks";
    const ready = latch(), release = latch();
    const editHeld = sql.begin(async tx => { await tx.unsafe("set local role authenticated"); await tx`select set_config('request.jwt.claim.sub',${b.id},true)`;
      await tx`select public.edit_qna_answer(${aid},${type},'편집 먼저','opinion')`; ready.release(); await release.promise; });
    await ready.promise; let settled = false;
    const lateVote = request(aid, type, "valid").then(r => { settled = true; return r; });
    try { await delay(150); assert.equal(settled, false); } finally { release.release(); }
    await editHeld; assert.equal((await lateVote).error?.code, "40001");
    const beforeVote = await stats(aid), ready2 = latch(), release2 = latch();
    const voteHeld = sql.begin(async tx => { await tx.unsafe("set local role authenticated"); await tx`select set_config('request.jwt.claim.sub',${a.id},true)`;
      await tx`select public.set_qna_currentness(${aid},${beforeVote.revision_id},'valid',null)`; ready2.release(); await release2.promise; });
    await ready2.promise; let editSettled = false;
    const lateEdit = b.client.rpc("edit_qna_answer", { p_answer_id: aid, p_expected_revision_id: beforeVote.revision_id, p_body: "평가 후 수정", p_answer_type: "opinion" }).then(r => { editSettled = true; return r; });
    try { await delay(150); assert.equal(editSettled, false); } finally { release2.release(); }
    await voteHeld; assert.equal((await lateEdit).error, null); assert.equal((await stats(aid)).currentness.valid_count, 0);
    assert.equal((await answerRevision(anon, aid, qid, beforeVote.revision_id)).currentness.valid_count, 1);
    pass("both real SQL/PostgREST held vote/edit orders: edited-first stale vote conflicts; vote-first stays in old snapshot, edit waits, fresh revision starts zero");

    stage = "eligibility races";
    for (const axis of ["restriction", "verification"]) {
      const rev = (await stats(aid)).revision_id, deniedReady = latch(), deniedRelease = latch();
      const disabling = sql.begin(async tx => {
        if (axis === "restriction") await tx`update auth_private.operational_restrictions set restricted=true where account_id=${c.account_id}`;
        else await tx`update auth_private.member_verifications set state='revoked' where account_id=${c.account_id}`;
        deniedReady.release(); await deniedRelease.promise;
      });
      await deniedReady.promise; let deniedSettled = false;
      const denied = request(aid, rev, "valid", (await detail(c.client, aid)).currentness_token, c.client).then(r => { deniedSettled = true; return r; });
      try { await delay(150); assert.equal(deniedSettled, false); } finally { deniedRelease.release(); }
      await disabling; assert.equal((await denied).error?.code, "42501");
      if (axis === "restriction") await sql`update auth_private.operational_restrictions set restricted=false where account_id=${c.account_id}`;
      else await sql`update auth_private.member_verifications set state='verified' where account_id=${c.account_id}`;
      const prior = await detail(c.client, aid), allowedReady = latch(), allowedRelease = latch();
      const next = prior.my_currentness === "valid" ? "changed" : "valid";
      const allowed = sql.begin(async tx => { await tx.unsafe("set local role authenticated"); await tx`select set_config('request.jwt.claim.sub',${c.id},true)`;
        await tx`select public.set_qna_currentness(${aid},${rev},${next},${prior.currentness_token})`; allowedReady.release(); await allowedRelease.promise; });
      await allowedReady.promise; let disabledSettled = false;
      const after = (axis === "restriction" ? sql`update auth_private.operational_restrictions set restricted=true where account_id=${c.account_id}`
        : sql`update auth_private.member_verifications set state='revoked' where account_id=${c.account_id}`).then(r => { disabledSettled = true; return r; });
      try { await delay(150); assert.equal(disabledSettled, false); } finally { allowedRelease.release(); }
      await allowed; await after; assert.equal((await detail(c.client, aid)).my_currentness, next);
      assert.equal((await request(aid, rev, null, (await detail(c.client, aid)).currentness_token, c.client)).error?.code, "42501");
      if (axis === "restriction") await sql`update auth_private.operational_restrictions set restricted=false where account_id=${c.account_id}`;
      else await sql`update auth_private.member_verifications set state='verified' where account_id=${c.account_id}`;
    }
    pass("restriction/revocation versus vote in both held orders: current eligibility serialized, prior legitimate vote retained, later writes denied");

    stage = "first answer question lock";
    await clearRate(); const lockQ = await createQuestion(a.client, { title: `질문 잠금 ${f.tag}`, body: "수정 전", category: "other" });
    const lockRevision = (await questionDetail(anon, lockQ)).question.revision_id, ready3 = latch(), release3 = latch();
    const firstAnswer = sql.begin(async tx => { await tx.unsafe("set local role authenticated"); await tx`select set_config('request.jwt.claim.sub',${b.id},true)`;
      await tx`select public.create_qna_answer(${lockQ},'첫 답변','opinion')`; ready3.release(); await release3.promise; });
    await ready3.promise; let questionSettled = false;
    const lateQuestionEdit = a.client.rpc("edit_qna_question", { p_question_id: lockQ, p_expected_revision_id: lockRevision, p_title: "바꾸기", p_body: "늦은 수정", p_category: "other", p_preserve_topic: true }).then(r => { questionSettled = true; return r; });
    try { await delay(150); assert.equal(questionSettled, false); } finally { release3.release(); }
    await firstAnswer; assert.equal((await lateQuestionEdit).error?.code, "P2101"); assert.equal((await questionDetail(anon, lockQ)).question.body, "수정 전");
    await clearRate(); const earlyQ = await createQuestion(a.client, { title: `질문 수정 먼저 ${f.tag}`, body: "원문", category: "other" });
    const earlyRevision = (await questionDetail(anon, earlyQ)).question.revision_id, ready4 = latch(), release4 = latch();
    const earlyEdit = sql.begin(async tx => { await tx.unsafe("set local role authenticated"); await tx`select set_config('request.jwt.claim.sub',${a.id},true)`;
      await tx`select public.edit_qna_question(${earlyQ},${earlyRevision},'답변 전 수정','답변 전 내용','other',true)`; ready4.release(); await release4.promise; });
    await ready4.promise; let answerSettled = false;
    const laterAnswer = b.client.rpc("create_qna_answer", { p_question_id: earlyQ, p_body: "새 내용의 답변", p_answer_type: "opinion" }).then(r => { answerSettled = true; return r; });
    try { await delay(150); assert.equal(answerSettled, false); } finally { release4.release(); }
    await earlyEdit; assert.equal((await laterAnswer).error, null);
    const locked = (await questionDetail(anon, earlyQ)).question; assert.equal(locked.body, "답변 전 내용");
    assert.equal((await a.client.rpc("edit_qna_question", { p_question_id: earlyQ, p_expected_revision_id: locked.revision_id, p_title: locked.title, p_body: locked.body, p_category: "other", p_preserve_topic: true })).error?.code, "P2101");
    assert.equal((await a.client.rpc("delete_qna_question", { p_question_id: earlyQ, p_expected_revision_id: locked.revision_id })).error?.code, "P1702");
    pass("both first-answer/edit held orders, no attestation/no-op bypass after answer, edit-before-answer valid, permanent delete lock");

    stage = "evidence revision retention";
    await clearRate(); const storage = evidenceStorage(f.env);
    const official = await createAnswer(b.client, { question_id: qid, body: "공식 답변", answer_type: "official", source_description: "원 출처" }, { bytes: png, mimeType: "image/png" }, storage);
    const first = await detail(anon, official); await request(official, first.revision_id, "valid");
    const replaced = await editAnswer(b.client, { question_id: qid, answer_id: official, expected_revision_id: first.revision_id, body: "공식 답변", answer_type: "official", source_description: "원 출처" }, { bytes: jpeg, mimeType: "image/jpeg" }, storage);
    assert.equal((await stats(official)).currentness.valid_count, 0); assert.equal((await answerRevision(anon, official, qid, first.revision_id)).currentness.valid_count, 1);
    assert.deepEqual((await proxyEvidence(f.env, anon, official, first.revision_id)).bytes, png); assert.deepEqual((await proxyEvidence(f.env, anon, official, replaced)).bytes, jpeg);
    pass("evidence-only replacement creates fresh evaluation; previous PNG/current JPEG exact bytes and prior votes preserved");

    stage = "legacy 62-answer paging";
    for (const n of [0,1,20,21,41,62]) {
      await clearRate(); const pageQ = await createQuestion(a.client,{title:`현재성 경계 ${n} ${f.tag}`,body:"정렬 질문",category:"other"});
      const rows = await sql`insert into qna_private.answers(question_id,author_account_id,author_nickname,author_cohort,body,answer_type,created_at)
        select ${pageQ},${b.account_id},${b.nickname},26,'페이지 답변 '||i,'opinion','2026-10-10Z' from generate_series(1,${n})i returning answer_id,revision_id`;
      const newest = rows.map(r=>r.answer_id as string).sort().reverse(), oldest=rows.find(r=>r.answer_id===newest.at(-1));
      if(oldest) {
        assert.equal((await a.client.rpc("set_qna_helpfulness",{p_answer_id:oldest.answer_id,p_expected_revision_id:oldest.revision_id,p_value:"helpful",p_expected_event_id:null})).error,null);
        assert.equal((await request(oldest.answer_id,oldest.revision_id,"changed")).error,null);
      }
      for(const pin of [null,...(newest.length?[newest[0]]:[])]) {
        assert.equal((await a.client.rpc("set_qna_acceptance",{p_question_id:pageQ,p_answer_id:pin,p_expected_event_id:null})).error,null);
        for(const sort of ["newest","helpful"]) {
          const rest=newest.filter(id=>id!==pin), expected=sort==="helpful"&&oldest&&oldest.answer_id!==pin?[oldest.answer_id,...rest.filter(id=>id!==oldest.answer_id)]:rest;
          const pages=await Promise.all([1,2,3,4].map(page=>questionDetail(anon,pageQ,page,sort)));
          assert.deepEqual(pages.flatMap(p=>p.answers.map(a=>a.answer_id)),expected);
          assert.deepEqual(pages.map(p=>p.has_more),[1,2,3,4].map(p=>expected.length>p*20));
          for(const p of pages){assert.equal(p.accepted_answer?.answer_id??null,pin);assert.equal(p.question.answer_count,n);}
          for(const row of rows)assert.equal((await answerDetail(anon,row.answer_id,pageQ,sort)).answer_page,row.answer_id===pin?1:1+Math.floor(expected.indexOf(row.answer_id)/20));
        }
      }
    }
    pass("D-09 preserves 0/1/20/21/41/62 global D-11/newest/tied ordering, accepted pin, four bounded pages and every direct navigation");

    stage = "withdrawal races";
    const beforeWithdraw = await detail(a.client, aid), ready5 = latch(), release5 = latch();
    const voteBeforeWithdraw = sql.begin(async tx => { await tx.unsafe("set local role authenticated"); await tx`select set_config('request.jwt.claim.sub',${a.id},true)`;
      await tx`select public.set_qna_currentness(${aid},${beforeWithdraw.revision_id},'valid',${beforeWithdraw.currentness_token})`; ready5.release(); await release5.promise; });
    await ready5.promise; let withdrawnSettled = false;
    const withdrawal = a.client.rpc("withdraw_my_account").then(r => { withdrawnSettled = true; return r; });
    try { await delay(150); assert.equal(withdrawnSettled, false); } finally { release5.release(); }
    await voteBeforeWithdraw; assert.equal((await withdrawal).error, null);
    assert.equal((await request(aid, beforeWithdraw.revision_id, null)).error?.code, "42501");
    const ready6 = latch(), release6 = latch(), cBefore = await detail(c.client, aid);
    const withdrawalFirst = sql.begin(async tx => { await tx.unsafe("set local role authenticated"); await tx`select set_config('request.jwt.claim.sub',${c.id},true)`;
      await tx`select public.withdraw_my_account()`; ready6.release(); await release6.promise; });
    await ready6.promise; let lateSettled = false;
    const tooLate = request(aid, cBefore.revision_id, null, cBefore.currentness_token, c.client).then(r => { lateSettled = true; return r; });
    try { await delay(150); assert.equal(lateSettled, false); } finally { release6.release(); }
    await withdrawalFirst; assert.equal((await tooLate).error?.code, "42501");
    const saved = await sql`select * from qna_private.currentness_events where answer_id=${aid} order by event_id`;
    const historical = await answerHistory(anon, aid, qid);
    for (const user of [a, c]) assert.equal((await f.admin.auth.admin.deleteUser(user.id)).error, null);
    assert.equal((await f.admin.rpc("finish_account_cleanup", { p_account_id: a.account_id })).data, true);
    // Existing Auth waits for an archive disposition for voter-only accounts.
    // Confirm that baseline behavior, then supply the fixture's known absence
    // of public attribution to exercise completed private cleanup as well.
    assert.equal((await f.admin.rpc("finish_account_cleanup", { p_account_id: c.account_id })).data, false);
    assert.equal((await sql`select (select count(*) from qna_private.questions where author_account_id=${c.account_id})+
      (select count(*) from qna_private.answers where author_account_id=${c.account_id}) n`)[0].n, "0");
    await sql`update auth_private.archive_identity set public_attribution='none' where account_id=${c.account_id}`;
    assert.equal((await f.admin.rpc("finish_account_cleanup", { p_account_id: c.account_id })).data, true);
    assert.deepEqual(await sql`select * from qna_private.currentness_events where answer_id=${aid} order by event_id`, saved);
    assert.deepEqual(await answerHistory(anon, aid, qid), historical); await stats(aid);
    assert.equal((await questionDetail(anon, qid)).accepted_answer?.answer_id, aid);
    pass("both withdrawal/vote held orders, stale JWT/provider cleanup denial, current/historical evaluations and acceptance preserved");
    console.log(`PASS actual isolated currentness provider suite: ${groups} groups`);
  } finally { await f.cleanup(); }
}
run().catch((error: unknown) => { const e = error as Error & { code?: string }; console.error(JSON.stringify({ result: "FAIL actual currentness provider",
  errorClass: e.name, code: e.code, source: e.stack?.match(/currentness\.ts:\d+:\d+/)?.[0], sensitiveDetailsSuppressed: true })); process.exitCode = 1; });
