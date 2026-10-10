import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { qnaFixtures, png } from "./fixture";

async function run() {
  const f = await qnaFixtures(), { sql, target, users: [a, b, u, d] } = f;
  let groups = 0; const pass = (name: string) => { groups++; console.log("PASS production acceptance HTTP: " + name); };
  const browser = () => {
    const jar = new Map<string, string>();
    return { request: async (path: string, body?: URLSearchParams | FormData | string, origin = target.origin, type?: string) => {
      const r = await fetch(new URL(path, target.origin), { redirect: "manual", method: body === undefined ? "GET" : "POST", signal: AbortSignal.timeout(20000),
        headers: { Cookie: [...jar].map(([k, v]) => `${k}=${v}`).join("; "), ...(body === undefined ? {} : { Origin: origin }), ...(type ? { "Content-Type": type } : {}) }, body });
      for (const raw of r.headers.getSetCookie()) { const pair = raw.split(";", 1)[0], split = pair.indexOf("="), name = pair.slice(0, split), value = pair.slice(split + 1); if (!value || /max-age=0(?:;|$)/i.test(raw)) jar.delete(name); else jar.set(name, value); }
      assert.match(r.headers.get("cache-control") ?? "", /private/); assert.match(r.headers.get("cache-control") ?? "", /no-store/);
      if (r.headers.has("location")) assert.equal(new URL(r.headers.get("location")!).origin, target.origin); return r;
    } };
  };
  const ca = browser(), cb = browser(), cu = browser(), cd = browser(), guest = browser();
  const form = (fields: Record<string, string>) => new URLSearchParams(fields);
  const message = (r: Response) => new URL(r.headers.get("location")!).searchParams.get("message");
  const current = async (qid: string) => (await a.client.rpc("get_public_qna", { p_question_id: qid })).data;
  const action = (qid: string, aid: string | null, token: string | null) => form({ operation: aid ? "accept_answer" : "cancel_acceptance", question_id: qid, ...(aid ? { answer_id: aid } : {}), expected_event_id: token ?? "" });
  const clearRate = () => sql`delete from qna_private.write_windows where account_id=any(${f.users.map(u => u.account_id)}::uuid[])`;
  try {
    await sql`update auth_private.member_verifications set state='verified',verified_cohort=26 where account_id=any(${[a.account_id, b.account_id, d.account_id]}::uuid[])`;
    for (const [ctx, user] of [[ca, a], [cb, b], [cu, u], [cd, d]] as const) assert.equal((await ctx.request("/auth/actions", form({ operation: "login", email: user.email, password: f.password, next: "/qna" }))).status, 303);
    const created = await ca.request("/qna/actions", form({ operation: "question", title: `채택 HTTP ${f.tag}`, body: "질문 본문", category: "academic" })); assert.equal(message(created), "question_created");
    const qid = new URL(created.headers.get("location")!).pathname.split("/").pop()!;
    const official = new FormData(); for (const [key, value] of Object.entries({ operation: "answer", question_id: qid, body: "채택 전 공식 내용", answer_type: "official", source_description: "합성 학사자료" })) official.set(key, value); official.set("evidence", new File([png], "fixture.png", { type: "image/png" }));
    const answer = await cb.request("/qna/actions", official); assert.equal(message(answer), "answer_created"); const aid = new URL(answer.headers.get("location")!).hash.replace("#answer-", "");
    const selfResponse = await ca.request("/qna/actions", form({ operation: "answer", question_id: qid, body: "질문자의 자기 답변", answer_type: "opinion" })), self = new URL(selfResponse.headers.get("location")!).hash.replace("#answer-", "");
    const payload = action(qid, aid, null);
    for (const [ctx, expected] of [[guest, "unauthenticated"], [cu, "verification_required"], [cb, "forbidden"], [cd, "forbidden"]] as const) {
      assert.equal(message(await ctx.request("/qna/actions", payload)), expected);
      assert.ok(!(await (await ctx.request(`/qna/${qid}`)).text()).includes('value="accept_answer"'));
    }
    assert.equal(message(await ca.request("/qna/actions", payload, "http://example.invalid")), "forbidden");
    for (const tail of ["&actor_account_id=" + a.account_id, "&answer_id=" + aid, "&expected_event_id="]) assert.equal(message(await ca.request("/qna/actions", payload.toString() + tail, target.origin, "application/x-www-form-urlencoded")), "invalid_input");
    assert.equal(message(await ca.request("/qna/actions", action(qid, randomUUID(), null))), "not_found");
    assert.equal(message(await ca.request("/qna/actions", payload)), "acceptance_updated");
    const selected = await current(qid), initialRevision = selected.accepted_answer.accepted_revision_id;
    const html = await (await guest.request(`/qna/${qid}`)).text(); assert.ok(html.includes('data-accepted="true"') && html.includes("질문자 채택") && html.includes("채택 당시 내용 보기"));
    assert.ok(html.indexOf(`id="answer-${aid}"`) < html.indexOf(`id="answer-${self}"`)); assert.equal((html.match(new RegExp(`id="answer-${aid}"`, "g")) ?? []).length, 1);
    for (const user of f.users) for (const privateValue of [user.id, user.account_id, user.email]) assert.ok(!html.includes(privateValue));
    pass("cookie ownership matrix, cross-origin/forged/duplicate/absent inputs denied; owner selection matches DB, pinned label/snapshot link and private no-store allowlist");

    assert.equal(message(await ca.request("/qna/actions", payload)), "acceptance_updated");
    assert.equal(message(await ca.request("/qna/actions", action(qid, self, null))), "conflict");
    const swap = await ca.request("/qna/actions", action(qid, self, selected.acceptance_token)); assert.equal(message(swap), "acceptance_updated");
    assert.equal(new URL(swap.headers.get("location")!).hash, `#answer-${self}`); let data = await current(qid); assert.equal(data.accepted_answer.answer_id, self);
    assert.equal(message(await ca.request("/qna/actions", action(qid, null, data.acceptance_token))), "acceptance_cancelled"); data = await current(qid); assert.equal(data.accepted_answer, null);
    assert.equal(message(await ca.request("/qna/actions", action(qid, aid, data.acceptance_token))), "acceptance_updated");
    const updated = await cb.request("/qna/actions", form({ operation: "edit_answer", question_id: qid, answer_id: aid, expected_revision_id: initialRevision, body: "채택 이후 경험 내용", answer_type: "experience", experience_period: "2026-2학기" })); assert.equal(message(updated), "answer_updated");
    const after = await (await guest.request(`/qna/${qid}`)).text(); assert.ok(after.includes("채택 이후 내용이 변경되었습니다.") && after.includes("채택 이후 경험 내용"));
    const snapshotPath = `/qna/${qid}/answers/${aid}/revisions/${initialRevision}`, snapshot = await (await guest.request(snapshotPath)).text();
    assert.ok(snapshot.includes("채택 전 공식 내용") && snapshot.includes("합성 학사자료") && snapshot.includes(`?revision=${initialRevision}`));
    const image = await guest.request(`/qna/evidence/${aid}?revision=${initialRevision}`); assert.equal(image.status, 200); assert.equal(image.headers.get("x-content-type-options"), "nosniff"); assert.deepEqual(new Uint8Array(await image.arrayBuffer()), png);
    for (const path of [`/qna/${qid}/answers/${self}/revisions/${initialRevision}`, `/qna/${randomUUID()}/answers/${aid}/revisions/${initialRevision}`, `/qna/${qid}/answers/${aid}/revisions/${randomUUID()}`]) assert.equal((await guest.request(path)).status, 404);
    await clearRate(); assert.equal(message(await cb.request("/qna/actions", form({ operation: "answer", question_id: qid, body: "채택 이후 새 답변", answer_type: "opinion" }))), "answer_created");
    pass("self change/cancel/replay/stale feedback, accepted edit retained, exact snapshot/historical PNG bytes survive, unrelated revision IDs 404, question remains answerable");

    await sql`insert into qna_private.answers(question_id,author_account_id,author_nickname,author_cohort,body,answer_type)
      select ${qid},${b.account_id},${b.nickname},26,'새 페이지 답변 '||n,'opinion' from generate_series(1,38)n`;
    const pages = await Promise.all([1, 2, 3].map(async page => (await (await guest.request(`/qna/${qid}?answers=${page}`)).text())));
    const ids = pages.map(page => [...page.matchAll(/id="answer-([a-f0-9-]{36})"/g)].map(match => match[1]));
    assert.deepEqual(ids.map(page => page.length), [21, 21, 1]); assert.ok(ids.every(page => page[0] === aid));
    const regular = ids.flatMap(page => page.slice(1)); assert.equal(regular.length, 40); assert.equal(new Set(regular).size, 40);
    assert.ok(pages[0].replace(/<!--.*?-->/g, "").includes("답변 41개"));
    assert.ok(!(await (await cb.request(`/qna/${qid}/answers/${self}/edit`)).text()).includes('value="edit_answer"'));
    const link = (await (await guest.request(`/qna/${qid}/answers/${self}/history`)).text()).match(/href="([^"]*\?answers=([23])#answer-[^"]+)"/); assert.ok(link);
    assert.ok((await (await guest.request(link[1])).text()).includes(`id="answer-${self}"`));
    const before = await current(qid), selfVersion = (await a.client.rpc("get_public_qna_answer", { p_answer_id: self })).data.revision_id;
    const editSelf = await ca.request("/qna/actions", form({ operation: "edit_answer", question_id: qid, answer_id: self, expected_revision_id: selfVersion, body: "오래된 자기 답변 수정", answer_type: "opinion" }));
    assert.equal(message(editSelf), "answer_updated"); assert.equal(new URL(editSelf.headers.get("location")!).searchParams.get("answers"), link[2]);
    assert.equal(message(await ca.request("/qna/actions", action(qid, self, before.acceptance_token))), "acceptance_updated");
    const pinned = await (await guest.request(`/qna/${qid}?answers=2`)).text(); assert.equal((pinned.match(new RegExp(`id="answer-${self}"`, "g")) ?? []).length, 1);
    assert.equal((await guest.request(`/qna/${qid}?answers=0`)).status, 404);
    pass("41-answer pages compose 1 pinned + 20/20/0 regular, no duplicates, exact totals and older-answer edit/history navigation adapt to acceptance");

    for (const state of ["revoked", "unverified"]) { await sql`update auth_private.member_verifications set state=${state},verified_cohort=null where account_id=${a.account_id}`; assert.equal(message(await ca.request("/qna/actions", action(qid, null, (await current(qid)).acceptance_token))), "verification_required"); }
    await sql`update auth_private.member_verifications set state='verified',verified_cohort=26 where account_id=${a.account_id}`;
    await sql`update auth_private.operational_restrictions set restricted=true where account_id=${a.account_id}`; assert.equal(message(await ca.request("/qna/actions", action(qid, null, (await current(qid)).acceptance_token))), "restricted");
    assert.ok(!(await (await ca.request(`/qna/${qid}`)).text()).includes('value="cancel_acceptance"'));
    await sql`update auth_private.operational_restrictions set restricted=false where account_id=${a.account_id}`;
    assert.equal(message(await ca.request("/qna/actions", action(qid, aid, (await current(qid)).acceptance_token))), "acceptance_updated");
    assert.equal((await a.client.rpc("withdraw_my_account")).error, null); assert.equal((await b.client.rpc("withdraw_my_account")).error, null);
    const denied = message(await ca.request("/qna/actions", action(qid, null, (await current(qid)).acceptance_token))); assert.ok(["withdrawn", "unauthenticated"].includes(denied ?? ""));
    const archived = await (await guest.request(`/qna/${qid}`)).text(); assert.ok(archived.includes("탈퇴됨") && archived.includes('data-accepted="true"'));
    assert.ok(!(await (await ca.request(`/qna/${qid}`)).text()).includes('value="cancel_acceptance"')); assert.ok((await (await guest.request(snapshotPath)).text()).includes("탈퇴됨"));
    pass("current revoke/unverified/restricted/withdrawn cookie denial, controls withheld, withdrawn selected answer and historical attribution remain public");
    console.log(`PASS production acceptance HTTP suite: ${groups} groups`);
  } finally { await f.cleanup(); }
}
run().catch((error: unknown) => { const e = error as Error & { code?: string }; console.error(JSON.stringify({ result: "FAIL production acceptance HTTP", errorClass: e.name, code: e.code, source: e.stack?.match(/acceptance-http\.ts:\d+:\d+/)?.[0], sensitiveDetailsSuppressed: true })); process.exitCode = 1; });
