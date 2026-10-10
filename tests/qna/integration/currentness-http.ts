import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { load } from "cheerio";
import { qnaFixtures } from "./fixture";

async function run() {
  const f = await qnaFixtures(), { sql, target, users: [a, b, u, c] } = f;
  let groups = 0; const pass = (name: string) => { groups++; console.log("PASS production currentness HTTP: " + name); };
  const browser = () => {
    const jar = new Map<string, string>();
    return { jar, request: async (path: string, body?: URLSearchParams | string, origin = target.origin, type?: string) => {
      const r = await fetch(new URL(path, target.origin), { redirect: "manual", method: body === undefined ? "GET" : "POST", signal: AbortSignal.timeout(20000),
        headers: { Cookie: [...jar].map(([k, v]) => `${k}=${v}`).join("; "), ...(body === undefined ? {} : { Origin: origin }), ...(type ? { "Content-Type": type } : {}) }, body });
      for (const raw of r.headers.getSetCookie()) { const pair = raw.split(";", 1)[0], split = pair.indexOf("="), name = pair.slice(0, split), value = pair.slice(split + 1); if (!value || /max-age=0(?:;|$)/i.test(raw)) jar.delete(name); else jar.set(name, value); }
      assert.match(r.headers.get("cache-control") ?? "", /private/); assert.match(r.headers.get("cache-control") ?? "", /no-store/);
      if (r.headers.has("location")) assert.equal(new URL(r.headers.get("location")!).origin, target.origin); return r;
    } };
  };
  const ca = browser(), cb = browser(), cu = browser(), cc = browser(), guest = browser();
  const form = (fields: Record<string, string>) => new URLSearchParams(fields);
  const message = (r: Response) => new URL(r.headers.get("location")!).searchParams.get("message");
  const clearRate = () => sql`delete from qna_private.write_windows where account_id=any(${f.users.map(user => user.account_id)}::uuid[])`;
  const details = async (answer: string, client = a.client, sort = "newest") => { const result = await client.rpc("get_public_qna_answer", { p_answer_id: answer, p_sort: sort }); assert.equal(result.error, null); const privateState = (await client.rpc("get_my_qna_currentness",{p_answer_ids:[answer]})).data?.[0];
    return { ...result.data,my_currentness:privateState?.value??null,currentness_token:privateState?.token??null }; };
  const action = (qid: string, answer: string, revision: string, value: string, token: string | null = null, sort = "newest") => form({ operation: "set_currentness", question_id: qid,
    answer_id: answer, expected_revision_id: revision, value, expected_token: token ?? "", sort });
  try {
    await sql`update auth_private.member_verifications set state='verified',verified_cohort=26 where account_id=any(${[a.account_id, b.account_id, c.account_id]}::uuid[])`;
    for (const [ctx, user] of [[ca, a], [cb, b], [cu, u], [cc, c]] as const) assert.equal((await ctx.request("/auth/actions", form({ operation: "login", email: user.email, password: f.password, next: "/qna" }))).status, 303);
    const created = await ca.request("/qna/actions", form({ operation: "question", title: `도움 HTTP ${f.tag}`, body: "질문 본문", category: "academic" })); assert.equal(message(created), "question_created");
    const qid = new URL(created.headers.get("location")!).pathname.split("/").pop()!;
    const unanswered = load(await (await ca.request(`/qna/${qid}`)).text()); assert.equal(unanswered(`a[href='/qna/${qid}/edit']`).length, 1);
    const answer = await cb.request("/qna/actions", form({ operation: "answer", question_id: qid, body: "도움 평가 답변", answer_type: "opinion" })); assert.equal(message(answer), "answer_created");
    const aid = new URL(answer.headers.get("location")!).hash.replace("#answer-", ""), initial = await details(aid);
    const selfResponse = await ca.request("/qna/actions", form({ operation: "answer", question_id: qid, body: "자기 답변", answer_type: "opinion" }));
    const self = new URL(selfResponse.headers.get("location")!).hash.replace("#answer-", ""), selfInitial = await details(self);
    const payload = action(qid, aid, initial.revision_id, "valid");
    for (const [ctx, expected] of [[guest, "unauthenticated"], [cu, "verification_required"], [cb, "forbidden"]] as const) assert.equal(message(await ctx.request("/qna/actions", payload)), expected);
    assert.equal(message(await ca.request("/qna/actions", action(qid, self, selfInitial.revision_id, "valid"))), "forbidden");
    assert.equal(message(await ca.request("/qna/actions", payload, "http://example.invalid")), "forbidden");
    for (const raw of [payload.toString() + "&actor_account_id=" + c.account_id, payload.toString() + "&value=changed", payload.toString().replace(/&expected_token=[^&]*/, ""), payload.toString().replace(/&expected_revision_id=[^&]*/, ""), "x".repeat(256 * 1024 + 1)])
      assert.equal(message(await ca.request("/qna/actions", raw, target.origin, "application/x-www-form-urlencoded")), "invalid_input");
    assert.equal(message(await ca.request("/qna/actions", action(randomUUID(), aid, initial.revision_id, "valid"))), "not_found");
    assert.equal((await details(aid)).currentness.valid_count, 0);
    for (const ctx of [guest, cu]) { const $ = load(await (await ctx.request(`/qna/${qid}`)).text()); assert.equal($('[value="set_currentness"]').length, 0); assert.ok($(`#answer-${aid}`).text().includes("현재도 유효해요 0")); }
    const owner = load(await (await ca.request(`/qna/${qid}`)).text()); assert.equal(owner(`#answer-${self} [value="set_currentness"]`).length, 0); assert.equal(owner(`a[href='/qna/${qid}/edit']`).length, 0);
    assert.ok(!(await (await ca.request(`/qna/${qid}/edit`)).text()).includes('value="edit_question"'));
    pass("production cookie guest/unverified/self/own-question-self denial, same-origin/forged/duplicate/omitted/oversize/scoped-parent checks, public counts and first-answer question lock");

    assert.equal(message(await ca.request("/qna/actions", payload)), "currentness_updated");
    assert.equal(message(await ca.request("/qna/actions", payload)), "currentness_updated");
    const first = await details(aid); assert.equal(first.currentness.valid_count, 1); assert.equal(first.my_currentness, "valid");
    assert.equal(message(await ca.request("/qna/actions", action(qid, aid, initial.revision_id, "changed"))), "conflict");
    assert.equal(message(await ca.request("/qna/actions", action(qid, aid, initial.revision_id, "changed", first.currentness_token))), "currentness_updated");
    const changedVote=await details(aid);
    assert.equal(message(await ca.request("/qna/actions",action(qid,aid,initial.revision_id,"inaccurate",changedVote.currentness_token))),"currentness_updated");
    const inaccurate=await details(aid); assert.equal(inaccurate.currentness.inaccurate_count,1); assert.equal(inaccurate.currentness.changed_latest_at,null);
    assert.ok(inaccurate.currentness.first_changed_report_at);
    assert.equal(message(await ca.request("/qna/actions",action(qid,aid,initial.revision_id,"changed",inaccurate.currentness_token))),"currentness_updated");
    const switched = await details(aid); assert.deepEqual([switched.currentness.valid_count, switched.currentness.changed_count], [0, 1]);
    assert.equal(message(await cc.request("/qna/actions", action(qid, aid, initial.revision_id, "valid"))), "currentness_updated");
    assert.equal(message(await ca.request("/qna/actions", action(qid, aid, initial.revision_id, "", switched.currentness_token))), "currentness_updated");
    const cancelled = await details(aid); assert.deepEqual([cancelled.currentness.valid_count, cancelled.currentness.changed_count, cancelled.my_currentness], [1, 0, null]);
    assert.equal(message(await ca.request("/qna/actions", action(qid, aid, initial.revision_id, "valid", cancelled.currentness_token))), "currentness_updated");
    assert.equal(message(await ca.request("/qna/actions", payload)), "conflict");
    const publicHtml = await (await guest.request(`/qna/${qid}`)).text(), publicDom = load(publicHtml);
    assert.ok(publicDom(`#answer-${aid}`).text().includes("현재도 유효해요 2") && publicDom(`#answer-${aid}`).text().includes("지금은 달라요 0"));
    for (const user of f.users) for (const privateValue of [user.id, user.account_id, user.email]) assert.ok(!publicHtml.includes(privateValue));
    assert.equal(publicDom('[name="expected_token"]').length, 0);
    const reports = load(publicHtml);
    assert.equal(reports('#answer-'+aid+' [data-currentness-status=changed] time').length,0);
    assert.ok(reports('#answer-'+aid).text().includes('변경 제보 이력') && reports('#answer-'+aid).text().includes('첫 변경 제보') && reports('#answer-'+aid).text().includes('실제 학교 제도 변경일을 뜻하지 않습니다'));
    pass("native HTTP set/replay/switch/cancel/ABA feedback, independent public counts, own selection and no other-voter identity/token exposure");

    assert.equal(message(await ca.request("/qna/actions", form({ operation: "accept_answer", question_id: qid, answer_id: aid, expected_event_id: "" }))), "acceptance_updated");
    const noOp = { operation: "edit_answer", question_id: qid, answer_id: aid, expected_revision_id: initial.revision_id, body: "  도움 평가 답변  ", answer_type: "opinion" };
    assert.equal(message(await cb.request("/qna/actions", form(noOp))), "answer_updated"); assert.equal((await details(aid)).revision_id, initial.revision_id); assert.equal((await details(aid)).currentness.valid_count, 2);
    assert.equal(message(await cb.request("/qna/actions", form({ ...noOp, body: "도움 평가 답변." }))), "answer_updated");
    const edited = await details(aid); assert.notEqual(edited.revision_id, initial.revision_id); assert.deepEqual([edited.currentness.valid_count, edited.currentness.changed_count, edited.my_currentness], [0, 0, null]);
    assert.equal(message(await ca.request("/qna/actions", payload)), "conflict");
    const history = load(await (await guest.request(`/qna/${qid}/answers/${aid}/history?sort=helpful`)).text());
    assert.ok(history('article').eq(1).text().includes("현재도 유효해요 2")); assert.equal(history('[value="set_currentness"]').length, 0);
    const snapshot = load(await (await guest.request(`/qna/${qid}/answers/${aid}/revisions/${initial.revision_id}`)).text()); assert.ok(snapshot('article').text().includes("현재도 유효해요 2"));
    const currentHtml = load(await (await guest.request(`/qna/${qid}`)).text()); assert.ok(currentHtml(`#answer-${aid}`).text().includes("이전 버전 평가 확인") && currentHtml(`#answer-${aid}`).text().includes("채택 이후 내용이 변경"));
    assert.equal((await a.client.rpc("get_public_qna", { p_question_id: qid })).data.accepted_answer.accepted_revision_id, initial.revision_id);
    pass("production normalized no-op retains votes; typo resets new version only, historical counts read-only, accepted exact revision and visible prior-evaluation guidance retained");

    const helpAction = (qid: string, answer: string, revision: string, value: string, token: string | null = null, sort="newest") => form({operation:"set_helpfulness",question_id:qid,answer_id:answer,expected_revision_id:revision,value,expected_event_id:token??"",sort});
    await sql`insert into qna_private.answers(question_id,author_account_id,author_nickname,author_cohort,body,answer_type)
      select ${qid},${b.account_id},${b.nickname},26,'정렬 답변 '||i,'opinion' from generate_series(1,60)i`;
    const late = (await sql`select answer_id,revision_id from qna_private.answers where answer_id=${self}`)[0];
    assert.equal((await details(self, c.client, "helpful")).answer_page, 4);
    const beforeLift=await cc.request("/qna/actions",action(qid,self,late.revision_id,"changed",null,"helpful"));
    assert.equal(message(beforeLift),"currentness_updated"); assert.equal(new URL(beforeLift.headers.get("location")!).searchParams.get("answers"),"4");
    assert.equal((await details(self,c.client,"helpful")).helpful_count,0);
    const lifted = await cc.request("/qna/actions", helpAction(qid, self, late.revision_id, "helpful", null, "helpful")), liftedUrl = new URL(lifted.headers.get("location")!);
    assert.equal(liftedUrl.searchParams.get("sort"), "helpful"); assert.equal(liftedUrl.searchParams.get("answers"), "1"); assert.equal(liftedUrl.hash, `#answer-${self}`);
    const firstPage = load(await (await guest.request(liftedUrl.pathname + liftedUrl.search)).text());
    assert.deepEqual(firstPage('article[id^="answer-"]').slice(0, 2).map((_i, el) => el.attribs.id).get(), [`answer-${aid}`, `answer-${self}`]);
    const pages = await Promise.all([1, 2, 3, 4].map(async page => load(await (await guest.request(`/qna/${qid}?sort=helpful&answers=${page}`)).text())));
    assert.deepEqual(pages.map($ => $('article[id^="answer-"]').length), [21, 21, 21, 2]);
    assert.equal(new Set(pages.flatMap($ => $('article[id^="answer-"]').slice(1).map((_i, el) => el.attribs.id).get())).size, 61);
    assert.ok(pages[0]('nav[aria-label="페이지 이동"] a').attr('href')?.includes("sort=helpful"));
    const token = (await details(self, c.client)).helpfulness_token;
    const unlifted = await cc.request("/qna/actions", helpAction(qid, self, late.revision_id, "", token, "helpful")), unliftedUrl = new URL(unlifted.headers.get("location")!);
    assert.equal(unliftedUrl.searchParams.get("answers"), "4"); assert.equal(unliftedUrl.searchParams.get("sort"), "helpful");
    assert.equal(load(await (await guest.request(unliftedUrl.pathname + unliftedUrl.search)).text())(`#answer-${self}`).length, 1);
    const link = load(await (await guest.request(`/qna/${qid}/answers/${self}/history?sort=helpful`)).text())('a').filter((_i, el) => load(el).text() === "현재 답변 보기").attr('href');
    assert.ok(link?.includes("answers=4") && link.includes("sort=helpful"));
    assert.equal((await guest.request(`/qna/${qid}?sort=forged`)).status, 404);
    pass("62 answers, global helpful ordering before pages, fixed pin, native post-vote page 4↔1 navigation, sort-aware history/pagination and invalid-sort 404");


    for (const state of ["unverified", "revoked"]) {
      await sql`update auth_private.member_verifications set state=${state} where account_id=${c.account_id}`;
      assert.equal(message(await cc.request("/qna/actions", action(qid, aid, edited.revision_id, "valid"))), "verification_required");
    }
    await sql`update auth_private.member_verifications set state='verified' where account_id=${c.account_id}`;
    await sql`update auth_private.operational_restrictions set restricted=true where account_id=${c.account_id}`;
    assert.equal(message(await cc.request("/qna/actions", action(qid, aid, edited.revision_id, "valid"))), "restricted");
    assert.equal(load(await (await cc.request(`/qna/${qid}`)).text())('[value="set_currentness"]').length, 0);
    await sql`update auth_private.operational_restrictions set restricted=false where account_id=${c.account_id}`;
    assert.equal(message(await cc.request("/qna/actions", action(qid, aid, edited.revision_id, "valid"))), "currentness_updated");
    const stale = browser(); for (const [key, value] of cc.jar) stale.jar.set(key, value);
    assert.equal(message(await cc.request("/auth/actions", form({ operation: "withdraw", confirm: "withdraw" }))), "withdrawn_done");
    assert.ok(["withdrawn", "unauthenticated"].includes(message(await stale.request("/qna/actions", action(qid, aid, edited.revision_id, "", (await details(aid, c.client)).currentness_token))) ?? ""));
    assert.equal((await details(aid, f.anon)).currentness.valid_count, 1);
    pass("current revoked/restricted/unverified and stale withdrawn cookies denied, controls withheld; legitimate current/historical evaluations remain counted");
    console.log(`PASS production currentness HTTP suite: ${groups} groups`);
  } finally { await f.cleanup(); }
}
run().catch((error: unknown) => { const e = error as Error & { code?: string }; console.error(JSON.stringify({ result: "FAIL production currentness HTTP", errorClass: e.name, code: e.code,
  source: e.stack?.match(/currentness-http\.ts:\d+:\d+/)?.[0], sensitiveDetailsSuppressed: true })); process.exitCode = 1; });
