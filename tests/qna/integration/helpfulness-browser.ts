import assert from "node:assert/strict";
import { qnaFixtures } from "./fixture";
import { disposableEdge } from "./browser-fixture";

let stage = "startup";
async function run() {
  const f = await qnaFixtures(), { sql, target, users: [userA, userB, userU, userC] } = f;
  let edge: Awaited<ReturnType<typeof disposableEdge>> | undefined, groups = 0;
  const pass = (name: string) => { groups++; console.log("PASS production helpfulness Edge: " + name); };
  const clearRate = () => sql`delete from qna_private.write_windows where account_id=any(${f.users.map(user => user.account_id)}::uuid[])`;
  const details = async (id: string, client = userA.client) => { const r = await client.rpc("get_public_qna_answer", { p_answer_id: id }); assert.equal(r.error, null); return r.data; };
  try {
    await sql`update auth_private.member_verifications set state='verified',verified_cohort=26 where account_id=any(${[userA.account_id, userB.account_id, userC.account_id]}::uuid[])`;
    edge = await disposableEdge();
    const a = await edge.context(), stale = await edge.context(), b = await edge.context(), c = await edge.context(), u = await edge.context(), guest = await edge.context();
    const login = async (ctx: typeof a, user: typeof userA) => { await ctx.navigate(`${target.origin}/login`); await ctx.submit("login", { email: user.email, password: f.password, next: "/qna" }); await ctx.wait("location.pathname==='/qna'"); };
    await login(a, userA); await login(stale, userA); await login(b, userB); await login(c, userC); await login(u, userU);
    stage = "first-answer lock";
    await a.navigate(`${target.origin}/qna/new`); await a.submit("question", { title: `도움 Edge ${f.tag}`, body: "질문 원문", category: "academic" });
    const qid = await a.evaluate("location.pathname.split('/').pop()"), url = `${target.origin}/qna/${qid}`;
    await stale.navigate(`${url}/edit`); assert.equal(await stale.evaluate("!!document.querySelector('[value=edit_question]')"), true);
    await b.navigate(url);
    const inert = '<script>window.__helpfulness_xss=1</script><img src=x onerror="window.__helpfulness_xss=2"> 도움 원문 한글';
    await b.submit("answer", { body: inert }); const aid = await b.evaluate("location.hash.replace('#answer-','')"), initial = await details(aid);
    await stale.submit("edit_question", { title: "늦은 수정", body: "금지", category: "academic" }); await stale.wait("location.search.includes('question_locked') && !!document.querySelector('[role=alert]')");
    await a.navigate(url); assert.equal(await a.evaluate(`!!document.querySelector('a[href="/qna/${qid}/edit"],a[href="/qna/${qid}/delete"]')`), false);
    await a.submit("answer", { body: "질문자의 자기 답변" }); const self = await a.evaluate("location.hash.replace('#answer-','')");
    for (const ctx of [guest, u]) { await ctx.navigate(url); assert.equal(await ctx.evaluate("!!document.querySelector('[value=set_helpfulness]')"), false); assert.equal(await ctx.evaluate("document.body.innerText.includes('도움돼요 0') && document.body.innerText.includes('도움되지 않았어요 0')"), true); }
    await b.navigate(url); assert.equal(await b.evaluate(`!!document.querySelector('#answer-${aid} [value=set_helpfulness]')`), false);
    await a.navigate(url); assert.equal(await a.evaluate(`!!document.querySelector('#answer-${self} [value=set_helpfulness]')`), false);
    pass("native first answer locks stale edit form, owner edit/delete links disappear; guest/unverified/self controls absent with readable separate counts");

    stage = "keyboard and transitions";
    await stale.navigate(url); await a.keyboard(`#answer-${aid} button[value=helpful]`);
    await a.wait("location.search.includes('helpfulness_updated') && !!document.querySelector('[role=status]')");
    assert.equal(await a.evaluate(`document.querySelector('#answer-${aid} button[value=helpful]').getAttribute('aria-pressed')==='true'`), true);
    await stale.vote(aid, "not_helpful"); await stale.wait("location.search.includes('conflict') && !!document.querySelector('[role=alert]')");
    assert.equal((await details(aid)).helpful_count, 1); assert.equal((await details(aid)).not_helpful_count, 0);
    await a.navigate(url); await a.vote(aid, "not_helpful"); assert.equal((await details(aid)).not_helpful_count, 1);
    await a.vote(aid, ""); assert.equal((await details(aid)).my_helpfulness, null);
    await a.vote(aid, "helpful"); await c.navigate(url); await c.vote(aid, "not_helpful");
    assert.deepEqual([(await details(aid)).helpful_count, (await details(aid)).not_helpful_count], [1, 1]);
    assert.equal((await userA.client.rpc("get_public_qna", { p_question_id: qid })).data.accepted_answer, null);
    await a.navigate(url); await a.submit("accept_answer", {}, `#answer-${aid}`); assert.equal((await details(aid)).helpful_count, 1);
    pass("keyboard Enter vote, accessible pressed/success state, stale conflict, native switch/cancel and independent second voter; acceptance stays independent");

    stage = "revision evaluations";
    await b.navigate(`${url}/answers/${aid}/edit`); assert.equal(await b.evaluate("document.body.innerText.includes('오타 수정도 새 버전')"), true);
    await clearRate(); await b.submit("edit_answer", { body: inert + "." });
    const changed = await details(aid); assert.notEqual(changed.revision_id, initial.revision_id); assert.equal(changed.helpful_count, 0); assert.equal(changed.not_helpful_count, 0);
    await guest.navigate(url); assert.equal(await guest.evaluate("document.body.innerText.includes('수정된 답변') && document.body.innerText.includes('이전 버전 평가 확인') && document.body.innerText.includes('채택 이후 내용이 변경')"), true);
    await guest.click(`#answer-${aid} a[href$='/revisions/${initial.revision_id}']`);
    assert.equal(await guest.evaluate("document.querySelector('article').innerText.includes('도움돼요 1') && document.querySelector('article').innerText.includes('도움되지 않았어요 1') && !document.querySelector('[value=set_helpfulness]')"), true);
    assert.equal(await guest.evaluate(`document.querySelector('article').innerText.includes(${JSON.stringify(inert)}) && window.__helpfulness_xss===undefined && !document.querySelector('[onerror]')`), true);
    await c.navigate(url); await c.vote(aid, "helpful");
    await b.navigate(`${url}/answers/${aid}/edit`); await b.submit("edit_answer", { body: "  " + inert + ".  " });
    assert.equal((await details(aid)).revision_id, changed.revision_id); assert.equal((await details(aid)).helpful_count, 1);
    pass("native typo-inclusive revision reset, historical 1/1 counts read-only with exact safe snapshot, retained acceptance/changed marker; normalized re-save retains current vote");

    stage = "global sorting/navigation";
    await sql`insert into qna_private.answers(question_id,author_account_id,author_nickname,author_cohort,body,answer_type)
      select ${qid},${userB.account_id},${userB.nickname},26,'정렬 답변 '||i,'opinion' from generate_series(1,39)i`;
    await c.navigate(`${url}?sort=helpful&answers=2`); await c.vote(self, "helpful");
    assert.equal(await c.evaluate(`new URLSearchParams(location.search).get('sort')==='helpful' && new URLSearchParams(location.search).get('answers')==='1' && document.querySelectorAll('article[id^=answer-]')[1].id==='answer-${self}'`), true);
    await c.vote(self, ""); assert.equal(await c.evaluate(`location.search.includes('answers=2') && location.search.includes('sort=helpful') && !!document.getElementById('answer-${self}')`), true);
    await c.click(`#answer-${self} a[href$='/history?sort=helpful']`); await c.click(`a[href*='#answer-${self}']`);
    assert.equal(await c.evaluate(`location.search.includes('answers=2') && location.search.includes('sort=helpful') && !!document.getElementById('answer-${self}')`), true);
    await c.submitSelector('form[aria-label="답변 정렬"]', { sort: "newest" }); assert.equal(await c.evaluate("location.search.includes('sort=newest') && !location.search.includes('answers=')"), true);
    const ids: string[][] = [];
    for (const page of [1, 2, 3]) { await guest.navigate(`${url}?sort=helpful&answers=${page}`); ids.push(await guest.evaluate("[...document.querySelectorAll('article[id^=answer-]')].map(a=>a.id)")); }
    assert.deepEqual(ids.map(page => page.length), [21, 21, 1]); assert.ok(ids.every(page => page[0] === `answer-${aid}`)); assert.equal(new Set(ids.flatMap(page => page.slice(1))).size, 40);
    pass("native helpful sort across all 41 answers, pin fixed, 20-row pages without duplicates; vote/cancel redirects 2↔1, history keeps sort, switching sort resets page");

    stage = "390/320 mobile and privacy";
    for (const width of [390, 320]) {
      for (const [ctx, kind] of [[a, "member"], [guest, "guest"]] as const) {
        await ctx.viewport(width); await ctx.navigate(`${url}?sort=helpful`);
        assert.equal(await ctx.evaluate("document.documentElement.scrollWidth<=innerWidth"), true);
        assert.equal(await ctx.evaluate("[...document.querySelectorAll('article button')].every(b=>{const r=b.getBoundingClientRect();return r.width>0&&r.width<=innerWidth&&r.height>=40&&!!b.textContent.trim();})"), true);
        await ctx.evaluate(`document.getElementById('answer-${aid}').scrollIntoView({block:'start'})`); await ctx.screenshot(kind, width);
      }
      await a.vote(aid, "not_helpful"); await a.vote(aid, ""); assert.equal((await details(aid)).helpful_count, 1);
      await guest.navigate(`${url}/answers/${aid}/history?sort=helpful`); assert.equal(await guest.evaluate("document.documentElement.scrollWidth<=innerWidth"), true); await guest.screenshot("history", width);
    }
    await guest.navigate(url);
    for (const user of f.users) for (const value of [user.id, user.account_id, user.email]) assert.equal(await guest.evaluate(`document.documentElement.innerHTML.includes(${JSON.stringify(value)})`), false);
    pass("390px/320px member/guest/history no overflow, visible 40px controls and native mobile actions work; six synthetic screenshots for visual inspection, no private voter/provider identity");

    stage = "revocation/restriction/withdrawal";
    for (const state of ["unverified", "revoked"]) { await sql`update auth_private.member_verifications set state=${state} where account_id=${userA.account_id}`; await a.navigate(url); assert.equal(await a.evaluate("!!document.querySelector('[value=set_helpfulness]')"), false); }
    await sql`update auth_private.member_verifications set state='verified' where account_id=${userA.account_id}`;
    await sql`update auth_private.operational_restrictions set restricted=true where account_id=${userA.account_id}`; await a.navigate(url); assert.equal(await a.evaluate("!!document.querySelector('[value=set_helpfulness]')"), false);
    await sql`update auth_private.operational_restrictions set restricted=false where account_id=${userA.account_id}`;
    assert.equal((await userC.client.rpc("withdraw_my_account")).error, null); await c.navigate(url); assert.equal(await c.evaluate("!!document.querySelector('[value=set_helpfulness]')"), false);
    assert.equal((await details(aid, f.anon)).helpful_count, 1);
    pass("revoked/unverified/restricted/withdrawn browser controls withheld; legitimately cast current/historical evaluations remain public");
    console.log(`PASS production helpfulness Edge suite: ${groups} groups`);
  } finally { await edge?.close(); await f.cleanup(); }
}
run().catch((error: unknown) => { const e = error as Error & { code?: string }; console.error(JSON.stringify({ result: "FAIL production helpfulness Edge", stage, errorClass: e.name, code: e.code,
  source: e.stack?.match(/helpfulness-browser\.ts:\d+:\d+/)?.[0], sensitiveDetailsSuppressed: true })); process.exitCode = 1; });
