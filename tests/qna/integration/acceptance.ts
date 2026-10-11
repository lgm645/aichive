import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { qnaFixtures, png, jpeg } from "./fixture";
import { createQuestion, createAnswer } from "../../../src/qna/write";
import { editAnswer } from "../../../src/qna/revisions";
import { setAcceptance } from "../../../src/qna/acceptance";
import { answerDetail, answerRevision, questionDetail } from "../../../src/qna/read";
import { proxyEvidence } from "./evidence-fixture";
import { evidenceStorage } from "../../../src/platform/qna/evidence-storage";

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
function latch() { let release!: () => void; const promise = new Promise<void>(resolve => { release = resolve; }); return { promise, release }; }
async function run() {
  const f = await qnaFixtures(), { sql, users: [a, b, u, d], anon, tag } = f;
  let groups = 0, stage = "start"; const pass = (name: string) => { groups++; console.log("PASS actual Q&A acceptance: " + name); };
  const clearRate = () => sql`delete from qna_private.write_windows where account_id=any(${f.users.map(u => u.account_id)}::uuid[])`;
  const create = (title: string, client = a.client) => createQuestion(client, { title: `${title} ${tag}`, body: "합성 질문", category: "academic" });
  const details = (qid: string) => questionDetail(anon, qid);
  const request = (qid: string, aid: string | null, token: string | null, client = a.client) => client.rpc("set_qna_acceptance", { p_question_id: qid, p_answer_id: aid, p_expected_event_id: token });
  const count = async (qid: string) => (await sql`select count(*)::int n from qna_private.acceptance_events where question_id=${qid}`)[0].n;
  try {
    await sql`update auth_private.member_verifications set state='verified',verified_cohort=26 where account_id=any(${[a.account_id, b.account_id, d.account_id]}::uuid[])`;
    const qid = await create("채택 질문"), aid = await createAnswer(b.client, { question_id: qid, body: "답변 B", answer_type: "opinion" }), self = await createAnswer(a.client, { question_id: qid, body: "자기 답변", answer_type: "opinion" });
    const other = await create("다른 작성자 질문", d.client), cross = await createAnswer(d.client, { question_id: other, body: "다른 질문 답변", answer_type: "opinion" });
    stage = "authorization";
    for (const client of [anon, b.client, u.client, d.client]) assert.ok((await request(qid, aid, null, client)).error);
    await sql`insert into auth_private.account_capabilities values(${d.account_id},'admin')`;
    assert.equal((await request(qid, aid, null, d.client)).error?.code, "42501");
    assert.ok((await a.client.rpc("set_qna_acceptance", { p_question_id: qid, p_answer_id: aid, p_expected_event_id: null, p_actor_account_id: a.account_id })).error);
    for (const id of [cross, randomUUID()]) assert.equal((await request(qid, id, null)).error?.code, "P0002");
    assert.equal((await request(randomUUID(), aid, null)).error?.code, "P0002");
    for (const state of ["unverified", "revoked"]) {
      await sql`update auth_private.member_verifications set state=${state},verified_cohort=null where account_id=${a.account_id}`;
      assert.equal((await request(qid, aid, null)).error?.code, "42501");
      await assert.rejects(setAcceptance(a.client, { question_id: qid, answer_id: aid, expected_event_id: null }), /verification_required/);
    }
    await sql`update auth_private.member_verifications set state='verified',verified_cohort=26 where account_id=${a.account_id}`;
    await sql`update auth_private.operational_restrictions set restricted=true where account_id=${a.account_id}`;
    assert.equal((await request(qid, aid, null)).error?.code, "42501");
    await sql`update auth_private.operational_restrictions set restricted=false where account_id=${a.account_id}`;
    await sql`update auth.users set email_confirmed_at=null where id=${u.id}`; assert.equal((await request(qid, aid, null, u.client)).error?.code, "42501");
    assert.equal(await count(qid), 0);
    pass("direct PostgREST owner/guest/answer-author/other-question-owner/unverified/revoked/restricted/unconfirmed/admin/forged/cross-question/absent denials and server gates");

    stage = "transitions";
    const initial = await answerDetail(anon, aid), t1 = await setAcceptance(a.client, { question_id: qid, answer_id: aid, expected_event_id: null }); assert.ok(t1);
    assert.equal((await request(qid, aid, null)).data, t1); assert.equal((await request(qid, aid, t1)).data, t1); assert.equal(await count(qid), 1);
    const t2 = (await request(qid, self, t1)).data as string; assert.ok(t2);
    const t3 = (await request(qid, null, t2)).data as string; assert.ok(t3); assert.equal((await details(qid)).accepted_answer, null);
    assert.equal((await request(qid, null, t2)).data, t3); assert.equal((await request(qid, self, null)).error?.code, "40001");
    const t4 = (await request(qid, aid, t3)).data as string; assert.ok(t4);
    await clearRate(); await createAnswer(b.client, { question_id: qid, body: "채택 이후 추가 답변", answer_type: "opinion" }); assert.equal((await details(qid)).question.answer_count, 3);
    const history = await sql`select * from qna_private.acceptance_events where question_id=${qid} order by occurred_at,event_id`;
    assert.equal(history.length, 4); assert.equal(history[0].actor_account_id, a.account_id); assert.equal(history[0].revision_id, initial.revision_id);
    assert.deepEqual(history.map(e => [e.previous_answer_id, e.answer_id]), [[null, aid], [aid, self], [self, null], [null, aid]]);
    for (const action of ["update qna_private.acceptance_events set occurred_at=now() where question_id=$1", "delete from qna_private.acceptance_events where question_id=$1"]) await assert.rejects(sql.unsafe(action, [qid]), e => (e as { code?: string }).code === "42501");
    for (const table of ["acceptance_events", "acceptance_state"]) for (const role of ["anon", "authenticated"]) {
      await assert.rejects(sql.begin(async tx => { await tx.unsafe(`set local role ${role}`); await tx`select set_config('request.jwt.claim.sub',${a.id},true)`; await tx.unsafe(`select * from qna_private.${table}`); }), e => (e as { code?: string }).code === "42501");
      const flags = (await sql`select relrowsecurity,has_table_privilege(${role},oid,'SELECT,INSERT,UPDATE,DELETE') allowed from pg_class where oid=${`qna_private.${table}`}::regclass`)[0]; assert.equal(flags.relrowsecurity, true); assert.equal(flags.allowed, false);
    }
    assert.ok((await a.client.schema("qna_private").from("acceptance_events").select()).error);
    pass("self acceptance, change/cancel/replay/ABA, continued answers, exact actor/revision audit, private RLS/grants and immutable privileged history");

    stage = "concurrent transitions";
    const same = await Promise.all([request(qid, self, t4), request(qid, self, t4)]); assert.ok(same.every(r => !r.error)); assert.equal(same[0].data, same[1].data); assert.equal(await count(qid), 5);
    const reset = (await request(qid, null, same[0].data)).data as string;
    const rivals = await Promise.all([request(qid, aid, reset), request(qid, self, reset)]); assert.equal(rivals.filter(r => !r.error).length, 1); assert.equal(rivals.filter(r => r.error?.code === "40001").length, 1);
    const now = await details(qid), otherAnswer = now.accepted_answer?.answer_id === aid ? self : aid;
    const changeCancel = await Promise.all([request(qid, otherAnswer, now.acceptance_token), request(qid, null, now.acceptance_token)]);
    assert.equal(changeCancel.filter(r => !r.error).length, 1); assert.equal(changeCancel.filter(r => r.error?.code === "40001").length, 1);
    assert.equal(await count(qid), 8); assert.equal((await sql`select count(*)::int n from qna_private.acceptance_state where question_id=${qid}`)[0].n, 1);
    pass("independent concurrent PostgREST identical replays, accept-vs-accept and change-vs-cancel: exactly one transition, one stale conflict, no lost selection");

    stage = "revision races";
    // Hold actual mutation transactions open, prove a competing operation waits.
    // Both lock orders are tested using distinct caller accounts/connections.
    await clearRate(); const raceQ = await create("修正 경합"), raceA = await createAnswer(b.client, { question_id: raceQ, body: "경합 원문", answer_type: "opinion" });
    const old = await answerDetail(anon, raceA), ready = latch(), release = latch();
    const editing = sql.begin(async tx => { await tx.unsafe("set local role authenticated"); await tx`select set_config('request.jwt.claim.sub',${b.id},true)`; await tx`select public.edit_qna_answer(${raceA},${old.revision_id},'편집 먼저','opinion')`; ready.release(); await release.promise; });
    await ready.promise; let settled = false; const accepting = request(raceQ, raceA, null).then(r => { settled = true; return r; });
    try { await delay(150); assert.equal(settled, false); } finally { release.release(); }
    await editing; assert.equal((await accepting).error, null); let detail = await details(raceQ); assert.equal(detail.accepted_answer?.accepted_revision_id, detail.accepted_answer?.revision_id); assert.equal(detail.accepted_answer?.body, "편집 먼저");
    const cancel = (await request(raceQ, null, detail.acceptance_token)).data as string, version = (await answerDetail(anon, raceA)).revision_id;
    const ready2 = latch(), release2 = latch();
    const acceptanceFirst = sql.begin(async tx => { await tx.unsafe("set local role authenticated"); await tx`select set_config('request.jwt.claim.sub',${a.id},true)`; await tx`select public.set_qna_acceptance(${raceQ},${raceA},${cancel})`; ready2.release(); await release2.promise; });
    await ready2.promise; let editedSettled = false; const lateEdit = b.client.rpc("edit_qna_answer", { p_answer_id: raceA, p_expected_revision_id: version, p_body: "편집 나중", p_answer_type: "opinion" }).then(r => { editedSettled = true; return r; });
    try { await delay(150); assert.equal(editedSettled, false); } finally { release2.release(); }
    await acceptanceFirst; assert.equal((await lateEdit).error, null); detail = await details(raceQ); assert.equal(detail.accepted_answer?.accepted_revision_id, version); assert.equal(detail.accepted_answer?.changed_since_acceptance, true);
    assert.equal((await answerRevision(anon, raceA, raceQ, version)).body, "편집 먼저");
    pass("accept-vs-edit both held transaction orders: selection waits for edited snapshot or edit waits for accepted snapshot, no deadlock/partial revision, acceptance retained");

    stage = "historical evidence";
    await clearRate(); const storage = evidenceStorage(f.env), official = await createAnswer(b.client, { question_id: qid, body: "채택 공식 PNG", answer_type: "official", source_description: "합성 출처" }, { bytes: png, mimeType: "image/png" }, storage);
    const officialInitial = await answerDetail(anon, official), current = await details(qid);
    const selected = (await request(qid, official, current.acceptance_token)).data as string;
    await editAnswer(b.client, { question_id: qid, answer_id: official, expected_revision_id: officialInitial.revision_id, body: "교체 JPEG", answer_type: "official", source_description: "새 출처" }, { bytes: jpeg, mimeType: "image/jpeg" }, storage);
    const replacement = await answerDetail(anon, official);
    await editAnswer(b.client, { question_id: qid, answer_id: official, expected_revision_id: replacement.revision_id, body: "의견 변경", answer_type: "opinion" });
    assert.deepEqual((await proxyEvidence(f.env, anon, official, officialInitial.revision_id)).bytes, png); assert.deepEqual((await proxyEvidence(f.env, anon, official, replacement.revision_id)).bytes, jpeg);
    const preserved = await details(qid); assert.equal(preserved.acceptance_token, selected); assert.equal(preserved.accepted_answer?.accepted_revision_id, officialInitial.revision_id); assert.equal(preserved.accepted_answer?.answer_type, "opinion");
    assert.equal((await answerRevision(anon, official, qid, officialInitial.revision_id)).source_description, "합성 출처");
    assert.doesNotMatch(JSON.stringify(preserved), /account_id|auth_user_id|email|previous_event_id|evidence_upload_id/);
    pass("accepted official PNG revision survives JPEG replacement then opinion edit; original/current images and snapshot bytes preserved; public DTO allowlist");

    stage = "paging";
    for (const n of [0, 1, 20, 21, 41]) {
      await clearRate(); const pageQ = await create(`페이지 ${n}`);
      const rows = await sql`insert into qna_private.answers(question_id,author_account_id,author_nickname,author_cohort,body,answer_type,created_at)
        select ${pageQ},${b.account_id},${b.nickname},26,'경계 답변 '||i,'opinion','2026-10-10Z' from generate_series(1,${n})i returning answer_id`;
      for (const selected of [null, ...(n ? [rows[0].answer_id] : [])]) {
        assert.equal((await request(pageQ, selected, null)).error, null);
        const pages = await Promise.all([1, 2, 3].map(p => questionDetail(anon, pageQ, p))), expected = rows.map(r => r.answer_id).filter(id => id !== selected).sort().reverse();
        assert.deepEqual(pages.flatMap(p => p.answers.map(a => a.answer_id)), expected); assert.deepEqual(pages.map(p => p.has_more), [expected.length > 20, expected.length > 40, false]);
        for (const page of pages) { assert.equal(page.question.answer_count, n); assert.equal(page.accepted_answer?.answer_id ?? null, selected); assert.ok(page.answers.length <= 20); }
        for (const [index, id] of expected.entries()) assert.equal((await answerDetail(anon, id)).answer_page, 1 + Math.floor(index / 20));
        if (selected) assert.equal((await answerDetail(anon, selected)).answer_page, 1);
      }
    }
    pass("real PostgREST 0/1/20/21/41, deterministic tied UUID pages, pinned-on-each-page without regular duplication, exact total/has_more/navigation");

    stage = "restriction race";
    const beforeRestriction = await details(qid), ready3 = latch(), release3 = latch();
    const restricting = sql.begin(async tx => { await tx`update auth_private.operational_restrictions set restricted=true where account_id=${a.account_id}`; ready3.release(); await release3.promise; });
    await ready3.promise; let deniedSettled = false; const pending = request(qid, self, beforeRestriction.acceptance_token).then(r => { deniedSettled = true; return r; });
    try { await delay(150); assert.equal(deniedSettled, false); } finally { release3.release(); }
    await restricting; assert.equal((await pending).error?.code, "42501"); assert.equal((await details(qid)).acceptance_token, beforeRestriction.acceptance_token);
    await sql`update auth_private.operational_restrictions set restricted=false where account_id=${a.account_id}`;
    const ready4 = latch(), release4 = latch();
    const selecting = sql.begin(async tx => { await tx.unsafe("set local role authenticated"); await tx`select set_config('request.jwt.claim.sub',${a.id},true)`; await tx`select public.set_qna_acceptance(${qid},${self},${beforeRestriction.acceptance_token})`; ready4.release(); await release4.promise; });
    await ready4.promise; let restrictedSettled = false; const laterRestriction = sql`update auth_private.operational_restrictions set restricted=true where account_id=${a.account_id}`.then(r => { restrictedSettled = true; return r; });
    try { await delay(150); assert.equal(restrictedSettled, false); } finally { release4.release(); }
    await selecting; await laterRestriction; assert.equal((await details(qid)).accepted_answer?.answer_id, self); assert.equal((await request(qid, null, (await details(qid)).acceptance_token)).error?.code, "42501");
    await sql`update auth_private.operational_restrictions set restricted=false where account_id=${a.account_id}`;
    pass("restriction-vs-acceptance both held orders recheck/serialize eligibility: restricted-first denied, selected-first retained, later mutation denied");

    stage = "withdrawal races";
    const ready5 = latch(), release5 = latch(), beforeWithdrawal = await details(qid);
    const selectBeforeWithdraw = sql.begin(async tx => { await tx.unsafe("set local role authenticated"); await tx`select set_config('request.jwt.claim.sub',${a.id},true)`; await tx`select public.set_qna_acceptance(${qid},${aid},${beforeWithdrawal.acceptance_token})`; ready5.release(); await release5.promise; });
    await ready5.promise; let withdrawalSettled = false; const withdrawing = a.client.rpc("withdraw_my_account").then(r => { withdrawalSettled = true; return r; });
    try { await delay(150); assert.equal(withdrawalSettled, false); } finally { release5.release(); }
    await selectBeforeWithdraw; assert.equal((await withdrawing).error, null);
    const retained = await details(qid), historyBefore = await sql`select * from qna_private.acceptance_events where question_id=${qid} order by occurred_at,event_id`;
    assert.equal(retained.accepted_answer?.answer_id, aid); assert.equal(retained.question.author.withdrawn, true);
    for (const id of [null, self]) assert.equal((await request(qid, id, retained.acceptance_token)).error?.code, "42501");
    const ready6 = latch(), release6 = latch();
    const withdrawFirst = sql.begin(async tx => { await tx.unsafe("set local role authenticated"); await tx`select set_config('request.jwt.claim.sub',${d.id},true)`; await tx`select public.withdraw_my_account()`; ready6.release(); await release6.promise; });
    await ready6.promise; let lateSettled = false; const tooLate = request(other, cross, null, d.client).then(r => { lateSettled = true; return r; });
    try { await delay(150); assert.equal(lateSettled, false); } finally { release6.release(); }
    await withdrawFirst; assert.equal((await tooLate).error?.code, "42501"); assert.equal(await count(other), 0);
    assert.equal((await b.client.rpc("withdraw_my_account")).error, null);
    for (const user of [a, b]) assert.equal((await f.admin.auth.admin.deleteUser(user.id)).error, null);
    const archived = await details(qid); assert.equal(archived.accepted_answer?.author.withdrawn, true); assert.equal(archived.accepted_answer?.author.nickname, b.nickname);
    assert.deepEqual(await sql`select * from qna_private.acceptance_events where question_id=${qid} order by occurred_at,event_id`, historyBefore);
    assert.equal((await answerRevision(anon, official, qid, officialInitial.revision_id)).author.withdrawn, true);
    pass("withdrawal-vs-acceptance both held orders, stale JWT/provider unlink denied, question/answer withdrawal attribution and immutable selection/history/evidence retained");
    console.log(`PASS actual Q&A acceptance provider: ${groups} groups`);
  } finally { await f.cleanup(); }
}
run().catch((error: unknown) => { const e = error as Error & { code?: string }; console.error(JSON.stringify({ result: "FAIL actual Q&A acceptance provider", errorClass: e.name, code: e.code, source: e.stack?.match(/acceptance\.ts:\d+:\d+/)?.[0], sensitiveDetailsSuppressed: true })); process.exitCode = 1; });
