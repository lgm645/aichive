import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { qnaFixtures, png, jpeg } from "./fixture";
import { createQuestion, createAnswer } from "../../../src/qna/write";
import { editAnswer } from "../../../src/qna/revisions";
import { setHelpfulness } from "../../../src/qna/helpfulness";
import { answerDetail, answerRevision, answerHistory, questionDetail } from "../../../src/qna/read";
import { evidenceStorage } from "../../../src/platform/qna/evidence-storage";
import { proxyEvidence } from "./evidence-fixture";
import type { Helpfulness } from "../../../src/qna/public";

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
function latch() { let release!: () => void; const promise = new Promise<void>(resolve => { release = resolve; }); return { promise, release }; }
async function run() {
  const f = await qnaFixtures(), { sql, users: [a, b, u, c], anon } = f;
  let groups = 0, stage = "start"; const pass = (name: string) => { groups++; console.log("PASS actual helpfulness: " + name); };
  const clearRate = () => sql`delete from qna_private.write_windows where account_id=any(${f.users.map(user => user.account_id)}::uuid[])`;
  const request = (answer: string, revision: string, value: Helpfulness | null, token: string | null = null, client = a.client) =>
    client.rpc("set_qna_helpfulness", { p_answer_id: answer, p_expected_revision_id: revision, p_value: value, p_expected_event_id: token });
  const stats = async (answer: string) => {
    const current = await answerDetail(anon, answer);
    const stored = (await sql`select count(*) filter(where e.value='helpful')::int helpful,count(*) filter(where e.value='not_helpful')::int unhelpful
      from qna_private.helpfulness_state s join qna_private.helpfulness_events e using(answer_id,revision_id,actor_account_id,event_id)
      where s.answer_id=${answer} and s.revision_id=${current.revision_id}`)[0];
    assert.deepEqual([current.helpful_count, current.not_helpful_count], [stored.helpful, stored.unhelpful]);
    return current;
  };
  try {
    await sql`update auth_private.member_verifications set state='verified',verified_cohort=26 where account_id=any(${[a.account_id, b.account_id, c.account_id]}::uuid[])`;
    const qid = await createQuestion(a.client, { title: `평가 ${f.tag}`, body: "평가 합성 질문", category: "academic" });
    const aid = await createAnswer(b.client, { question_id: qid, body: "원문 답변", answer_type: "opinion" });
    const self = await createAnswer(a.client, { question_id: qid, body: "질문자 자기 답변", answer_type: "opinion" });
    const initial = await answerDetail(anon, aid), selfInitial = await answerDetail(anon, self);
    stage = "eligibility/privacy";
    for (const client of [anon, u.client, b.client]) assert.ok((await request(aid, initial.revision_id, "helpful", null, client)).error);
    assert.equal((await request(self, selfInitial.revision_id, "helpful")).error?.code, "42501");
    for (const key of ["p_actor_account_id", "p_auth_user_id", "p_member", "p_question_id"]) assert.ok((await a.client.rpc("set_qna_helpfulness", {
      p_answer_id: aid, p_expected_revision_id: initial.revision_id, p_value: "helpful", p_expected_event_id: null, [key]: c.account_id })).error);
    assert.equal((await request(randomUUID(), initial.revision_id, "helpful")).error?.code, "P0002");
    for (const table of ["helpfulness_events", "helpfulness_state"]) for (const role of ["anon", "authenticated"]) {
      await assert.rejects(sql.begin(async tx => { await tx.unsafe(`set local role ${role}`); await tx`select set_config('request.jwt.claim.sub',${a.id},true)`; await tx.unsafe(`select * from qna_private.${table}`); }), e => (e as { code?: string }).code === "42501");
      const flags = (await sql`select relrowsecurity,has_table_privilege(${role},oid,'SELECT,INSERT,UPDATE,DELETE') allowed from pg_class where oid=${`qna_private.${table}`}::regclass`)[0];
      assert.equal(flags.relrowsecurity, true); assert.equal(flags.allowed, false);
      assert.ok((await a.client.schema("qna_private").from(table).select()).error);
    }
    for (const state of ["unverified", "revoked"]) {
      await sql`update auth_private.member_verifications set state=${state} where account_id=${a.account_id}`;
      assert.equal((await request(aid, initial.revision_id, "helpful")).error?.code, "42501");
      await assert.rejects(setHelpfulness(a.client, { question_id: qid, answer_id: aid, expected_revision_id: initial.revision_id, value: "helpful", expected_event_id: null }), /verification_required/);
    }
    await sql`update auth_private.member_verifications set state='verified' where account_id=${a.account_id}`;
    await sql`update auth_private.operational_restrictions set restricted=true where account_id=${a.account_id}`;
    assert.equal((await request(aid, initial.revision_id, "helpful")).error?.code, "42501");
    await sql`update auth_private.operational_restrictions set restricted=false where account_id=${a.account_id}`;
    await sql`update auth.users set email_confirmed_at=null where id=${u.id}`;
    assert.equal((await request(aid, initial.revision_id, "helpful", null, u.client)).error?.code, "42501");
    pass("authenticated PostgREST/server eligibility, self/own-question-self/forged identity/unconfirmed denial, private schemas/RLS/grants");

    stage = "transitions/concurrency";
    assert.equal((await request(aid, initial.revision_id, null)).data, null);
    const same = await Promise.all([request(aid, initial.revision_id, "helpful"), request(aid, initial.revision_id, "helpful")]);
    assert.ok(same.every(r => !r.error)); assert.equal(same[0].data, same[1].data); const t1 = same[0].data as string;
    assert.deepEqual([(await stats(aid)).helpful_count, (await stats(aid)).not_helpful_count], [1, 0]);
    const rivals = await Promise.all([request(aid, initial.revision_id, "not_helpful", t1), request(aid, initial.revision_id, null, t1)]);
    assert.equal(rivals.filter(r => !r.error).length, 1); assert.equal(rivals.filter(r => r.error?.code === "40001").length, 1);
    let mine = await answerDetail(a.client, aid);
    const cancel = (await request(aid, initial.revision_id, null, mine.helpfulness_token)).data as string;
    const t2 = (await request(aid, initial.revision_id, "helpful", cancel)).data as string; assert.ok(t2);
    assert.equal((await request(aid, initial.revision_id, "helpful")).error?.code, "40001");
    assert.equal((await request(aid, initial.revision_id, "helpful", cancel)).data, t2);
    const other = (await request(aid, initial.revision_id, "not_helpful", null, c.client)).data as string; assert.ok(other);
    const current = await stats(aid); assert.deepEqual([current.helpful_count, current.not_helpful_count], [1, 1]);
    const guest = await answerDetail(anon, aid); assert.equal(guest.my_helpfulness, null); assert.equal(guest.helpfulness_token, null);
    assert.equal((await answerDetail(c.client, aid)).my_helpfulness, "not_helpful");
    const safe = JSON.stringify([guest, await answerDetail(a.client, aid), await answerHistory(anon, aid, qid)]);
    for (const user of f.users) assert.ok(!safe.includes(user.account_id) && !safe.includes(user.id) && !safe.includes(user.email));
    assert.doesNotMatch(safe, /actor_account_id|auth_user_id|previous_event_id|occurred_at/);
    for (const action of ["update qna_private.helpfulness_events set occurred_at=now() where answer_id=$1", "delete from qna_private.helpfulness_events where answer_id=$1"]) await assert.rejects(sql.unsafe(action, [aid]), e => (e as { code?: string }).code === "42501");
    pass("independent concurrent identical/rival/cancel requests, replay/ABA, one state per actor, separate authoritative counts and own-selection-only public DTOs");

    stage = "revision policy/acceptance";
    assert.equal((await a.client.rpc("set_qna_acceptance", { p_question_id: qid, p_answer_id: aid, p_expected_event_id: null })).error, null);
    await clearRate();
    assert.equal(await editAnswer(b.client, { question_id: qid, answer_id: aid, expected_revision_id: initial.revision_id, body: "  원문 답변  ", answer_type: "opinion" }), initial.revision_id);
    assert.equal((await answerDetail(a.client, aid)).helpfulness_token, t2);
    const typo = await editAnswer(b.client, { question_id: qid, answer_id: aid, expected_revision_id: initial.revision_id, body: "원문 답변.", answer_type: "opinion" });
    assert.notEqual(typo, initial.revision_id); assert.equal((await stats(aid)).helpful_count, 0);
    assert.equal((await request(aid, initial.revision_id, "not_helpful", t2)).error?.code, "40001");
    await request(aid, typo, "not_helpful");
    const type = await editAnswer(b.client, { question_id: qid, answer_id: aid, expected_revision_id: typo, body: "원문 답변.", answer_type: "experience", experience_period: "2026년" });
    assert.equal((await stats(aid)).not_helpful_count, 0);
    assert.deepEqual((await answerHistory(anon, aid, qid)).revisions.map(r => [r.helpful_count, r.not_helpful_count]), [[0, 0], [0, 1], [1, 1]]);
    const accepted = (await questionDetail(anon, qid)).accepted_answer!;
    assert.equal(accepted.accepted_revision_id, initial.revision_id); assert.equal(accepted.changed_since_acceptance, true);
    assert.equal((await answerRevision(anon, aid, qid, initial.revision_id)).body, "원문 답변");
    pass("approved typo/type reset, normalized no-op retention, current-only mutation, frozen prior evaluations and unchanged acceptance/exact snapshot");

    stage = "vote/edit locks";
    const ready = latch(), release = latch();
    const editHeld = sql.begin(async tx => { await tx.unsafe("set local role authenticated"); await tx`select set_config('request.jwt.claim.sub',${b.id},true)`;
      await tx`select public.edit_qna_answer(${aid},${type},'편집 먼저','opinion')`; ready.release(); await release.promise; });
    await ready.promise; let settled = false;
    const lateVote = request(aid, type, "helpful").then(r => { settled = true; return r; });
    try { await delay(150); assert.equal(settled, false); } finally { release.release(); }
    await editHeld; assert.equal((await lateVote).error?.code, "40001");
    const beforeVote = await stats(aid), ready2 = latch(), release2 = latch();
    const voteHeld = sql.begin(async tx => { await tx.unsafe("set local role authenticated"); await tx`select set_config('request.jwt.claim.sub',${a.id},true)`;
      await tx`select public.set_qna_helpfulness(${aid},${beforeVote.revision_id},'helpful',null)`; ready2.release(); await release2.promise; });
    await ready2.promise; let editSettled = false;
    const lateEdit = b.client.rpc("edit_qna_answer", { p_answer_id: aid, p_expected_revision_id: beforeVote.revision_id, p_body: "평가 후 수정", p_answer_type: "opinion" }).then(r => { editSettled = true; return r; });
    try { await delay(150); assert.equal(editSettled, false); } finally { release2.release(); }
    await voteHeld; assert.equal((await lateEdit).error, null); assert.equal((await stats(aid)).helpful_count, 0);
    assert.equal((await answerRevision(anon, aid, qid, beforeVote.revision_id)).helpful_count, 1);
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
      const denied = request(aid, rev, "helpful", (await answerDetail(c.client, aid)).helpfulness_token, c.client).then(r => { deniedSettled = true; return r; });
      try { await delay(150); assert.equal(deniedSettled, false); } finally { deniedRelease.release(); }
      await disabling; assert.equal((await denied).error?.code, "42501");
      if (axis === "restriction") await sql`update auth_private.operational_restrictions set restricted=false where account_id=${c.account_id}`;
      else await sql`update auth_private.member_verifications set state='verified' where account_id=${c.account_id}`;
      const prior = await answerDetail(c.client, aid), allowedReady = latch(), allowedRelease = latch();
      const next = prior.my_helpfulness === "helpful" ? "not_helpful" : "helpful";
      const allowed = sql.begin(async tx => { await tx.unsafe("set local role authenticated"); await tx`select set_config('request.jwt.claim.sub',${c.id},true)`;
        await tx`select public.set_qna_helpfulness(${aid},${rev},${next},${prior.helpfulness_token})`; allowedReady.release(); await allowedRelease.promise; });
      await allowedReady.promise; let disabledSettled = false;
      const after = (axis === "restriction" ? sql`update auth_private.operational_restrictions set restricted=true where account_id=${c.account_id}`
        : sql`update auth_private.member_verifications set state='revoked' where account_id=${c.account_id}`).then(r => { disabledSettled = true; return r; });
      try { await delay(150); assert.equal(disabledSettled, false); } finally { allowedRelease.release(); }
      await allowed; await after; assert.equal((await answerDetail(c.client, aid)).my_helpfulness, next);
      assert.equal((await request(aid, rev, null, (await answerDetail(c.client, aid)).helpfulness_token, c.client)).error?.code, "42501");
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
    const first = await answerDetail(anon, official); await request(official, first.revision_id, "helpful");
    const replaced = await editAnswer(b.client, { question_id: qid, answer_id: official, expected_revision_id: first.revision_id, body: "공식 답변", answer_type: "official", source_description: "원 출처" }, { bytes: jpeg, mimeType: "image/jpeg" }, storage);
    assert.equal((await stats(official)).helpful_count, 0); assert.equal((await answerRevision(anon, official, qid, first.revision_id)).helpful_count, 1);
    assert.deepEqual((await proxyEvidence(f.env, anon, official, first.revision_id)).bytes, png); assert.deepEqual((await proxyEvidence(f.env, anon, official, replaced)).bytes, jpeg);
    pass("evidence-only replacement creates fresh evaluation; previous PNG/current JPEG exact bytes and prior votes preserved");

    stage = "global pages/navigation";
    for (const n of [0, 1, 20, 21, 41]) {
      await clearRate(); const pageQ = await createQuestion(a.client, { title: `경계 ${n} ${f.tag}`, body: "정렬 질문", category: "other" });
      const rows = await sql`insert into qna_private.answers(question_id,author_account_id,author_nickname,author_cohort,body,answer_type,created_at)
        select ${pageQ},${b.account_id},${b.nickname},26,'페이지 답변 '||i,'opinion','2026-10-10Z' from generate_series(1,${n})i returning answer_id,revision_id`;
      const newest = rows.map(r => r.answer_id).sort().reverse(), oldest = rows.find(r => r.answer_id === newest.at(-1));
      let liftToken: string | null = null;
      if (oldest) liftToken = (await request(oldest.answer_id, oldest.revision_id, "helpful")).data as string;
      for (const pin of [null, ...(rows.length ? [newest[0]] : [])]) {
        assert.equal((await a.client.rpc("set_qna_acceptance", { p_question_id: pageQ, p_answer_id: pin, p_expected_event_id: null })).error, null);
        for (const sort of ["newest", "helpful"]) {
          const rest = newest.filter(id => id !== pin), expected = sort === "helpful" && oldest && oldest.answer_id !== pin ? [oldest.answer_id, ...rest.filter(id => id !== oldest.answer_id)] : rest;
          const pages = await Promise.all([1, 2, 3].map(page => questionDetail(anon, pageQ, page, sort)));
          assert.deepEqual(pages.flatMap(p => p.answers.map(answer => answer.answer_id)), expected);
          assert.deepEqual(pages.map(p => p.has_more), [expected.length > 20, expected.length > 40, false]);
          for (const page of pages) { assert.equal(page.question.answer_count, n); assert.equal(page.accepted_answer?.answer_id ?? null, pin); }
          for (const row of rows) assert.equal((await answerDetail(anon, row.answer_id, pageQ, sort)).answer_page, row.answer_id === pin ? 1 : 1 + Math.floor(expected.indexOf(row.answer_id) / 20));
        }
      }
      if (oldest && n > 20) {
        assert.equal((await request(oldest.answer_id, oldest.revision_id, null, liftToken)).error, null);
        const navigation = await answerDetail(anon, oldest.answer_id, pageQ, "helpful"); assert.equal(navigation.answer_page, 1 + Math.floor((n - 2) / 20));
        assert.ok((await questionDetail(anon, pageQ, navigation.answer_page, "helpful")).answers.some(answer => answer.answer_id === oldest.answer_id));
      }
    }
    pass("actual 0/1/20/21/41 global helpful/newest/tied ordering, pin exclusion, bounded reliable pages and navigation after vote/cancel/re-sort");

    stage = "withdrawal races";
    const beforeWithdraw = await answerDetail(a.client, aid), ready5 = latch(), release5 = latch();
    const voteBeforeWithdraw = sql.begin(async tx => { await tx.unsafe("set local role authenticated"); await tx`select set_config('request.jwt.claim.sub',${a.id},true)`;
      await tx`select public.set_qna_helpfulness(${aid},${beforeWithdraw.revision_id},'helpful',${beforeWithdraw.helpfulness_token})`; ready5.release(); await release5.promise; });
    await ready5.promise; let withdrawnSettled = false;
    const withdrawal = a.client.rpc("withdraw_my_account").then(r => { withdrawnSettled = true; return r; });
    try { await delay(150); assert.equal(withdrawnSettled, false); } finally { release5.release(); }
    await voteBeforeWithdraw; assert.equal((await withdrawal).error, null);
    assert.equal((await request(aid, beforeWithdraw.revision_id, null)).error?.code, "42501");
    const ready6 = latch(), release6 = latch(), cBefore = await answerDetail(c.client, aid);
    const withdrawalFirst = sql.begin(async tx => { await tx.unsafe("set local role authenticated"); await tx`select set_config('request.jwt.claim.sub',${c.id},true)`;
      await tx`select public.withdraw_my_account()`; ready6.release(); await release6.promise; });
    await ready6.promise; let lateSettled = false;
    const tooLate = request(aid, cBefore.revision_id, null, cBefore.helpfulness_token, c.client).then(r => { lateSettled = true; return r; });
    try { await delay(150); assert.equal(lateSettled, false); } finally { release6.release(); }
    await withdrawalFirst; assert.equal((await tooLate).error?.code, "42501");
    const saved = await sql`select * from qna_private.helpfulness_events where answer_id=${aid} order by event_id`;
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
    assert.deepEqual(await sql`select * from qna_private.helpfulness_events where answer_id=${aid} order by event_id`, saved);
    assert.deepEqual(await answerHistory(anon, aid, qid), historical); await stats(aid);
    assert.equal((await questionDetail(anon, qid)).accepted_answer?.answer_id, aid);
    pass("both withdrawal/vote held orders, stale JWT/provider cleanup denial, current/historical evaluations and acceptance preserved");
    console.log(`PASS actual isolated helpfulness provider suite: ${groups} groups`);
  } finally { await f.cleanup(); }
}
run().catch((error: unknown) => { const e = error as Error & { code?: string }; console.error(JSON.stringify({ result: "FAIL actual helpfulness provider",
  errorClass: e.name, code: e.code, source: e.stack?.match(/helpfulness\.ts:\d+:\d+/)?.[0], sensitiveDetailsSuppressed: true })); process.exitCode = 1; });
