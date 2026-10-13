import assert from "node:assert/strict";
import { qnaFixtures, png, jpeg, invalidImages } from "./fixture";

async function run() {
  const f = await qnaFixtures(), { sql, target, users: [userA, userB, userU] } = f;
  let groups = 0; const pass = (name: string) => { groups++; console.log("PASS actual Q&A revision HTTP: " + name); };
  const browser = () => {
    const jar = new Map<string, string>();
    const request = async (path: string, body?: URLSearchParams | FormData | string, origin = target.origin, type?: string) => {
      const r = await fetch(new URL(path, target.origin), { redirect: "manual", method: body === undefined ? "GET" : "POST", signal: AbortSignal.timeout(20000),
        headers: { Cookie: [...jar].map(([k, v]) => `${k}=${v}`).join("; "), ...(body === undefined ? {} : { Origin: origin }), ...(type ? { "Content-Type": type } : {}) }, body });
      for (const raw of r.headers.getSetCookie()) { const pair = raw.split(";", 1)[0], split = pair.indexOf("="), name = pair.slice(0, split), value = pair.slice(split + 1); if (!value || /max-age=0(?:;|$)/i.test(raw)) jar.delete(name); else jar.set(name, value); }
      assert.match(r.headers.get("cache-control") ?? "", /private/); assert.match(r.headers.get("cache-control") ?? "", /no-store/);
      if (r.headers.has("location")) assert.equal(new URL(r.headers.get("location")!).origin, target.origin);
      return r;
    };
    return { request, jar };
  };
  const a = browser(), b = browser(), u = browser(), guest = browser();
  const form = (values: Record<string, string>) => new URLSearchParams(values);
  const message = (r: Response) => new URL(r.headers.get("location")!).searchParams.get("message");
  const version = (html: string) => { const id = html.match(/name="expected_revision_id"[^>]*value="([a-f0-9-]{36})"/)?.[1]; assert.ok(id); return id; };
  const clearRate = () => sql`delete from qna_private.write_windows where account_id=any(${[userA.account_id, userB.account_id]}::uuid[])`;
  try {
    await sql`update auth_private.member_verifications set state='verified',verified_cohort=26 where account_id=any(${[userA.account_id, userB.account_id]}::uuid[])`;
    for (const [ctx, user] of [[a, userA], [b, userB], [u, userU]] as const) assert.equal((await ctx.request("/auth/actions", form({ operation: "login", email: user.email, password: f.password, next: "/qna" }))).status, 303);
    const created = await a.request("/qna/actions", form({ operation: "question", title: `수정 HTTP ${f.tag}`, body: "최초 본문", category: "academic" })); assert.equal(message(created), "question_created");
    const qid = new URL(created.headers.get("location")!).pathname.split("/").pop()!;
    const firstEdit = await (await a.request(`/qna/${qid}/edit`)).text(), initial = version(firstEdit);
    assert.ok(firstEdit.includes("최초 본문")); assert.ok(!(await (await b.request(`/qna/${qid}/edit`)).text()).includes('name="expected_revision_id"'));
    assert.ok(!(await (await guest.request(`/qna/${qid}/edit`)).text()).includes('name="expected_revision_id"'));
    const edit = { operation: "edit_question", question_id: qid, expected_revision_id: initial, title: "한글 보완 제목", body: "수정 전후 한글", category: "academic" };
    for (const [ctx, expected] of [[guest, "unauthenticated"], [u, "verification_required"], [b, "forbidden"]] as const) assert.equal(message(await ctx.request("/qna/actions", form(edit))), expected);
    assert.equal(message(await a.request("/qna/actions", form(edit), "http://example.invalid")), "forbidden");
    assert.equal(message(await a.request("/qna/actions", form({ ...edit, account_id: userB.account_id }))), "invalid_input");
    assert.equal(message(await a.request("/qna/actions", form(edit))), "question_updated");
    const second = version(await (await a.request(`/qna/${qid}/edit`)).text()); assert.notEqual(second, initial);
    assert.equal(message(await a.request("/qna/actions", form(edit))), "conflict");
    assert.equal(message(await a.request("/qna/actions", form({ ...edit, expected_revision_id: second }))), "question_updated");
    assert.equal(version(await (await a.request(`/qna/${qid}/edit`)).text()), second);
    const history = (await (await guest.request(`/qna/${qid}/history`)).text()).replace(/<!--.*?-->/g, ""); assert.ok(history.includes("최초 본문") && history.includes("수정 전후 한글") && history.includes("버전 2") && history.includes("최초 게시"));
    const detail = await (await guest.request(`/qna/${qid}`)).text(); assert.ok(detail.includes("수정됨") && detail.includes("한글 보완 제목"));
    for (const id of [userA.account_id, userA.id, userA.email]) assert.ok(!history.includes(id) && !detail.includes(id));
    pass("production native cookie login, guest/unverified/cross-author edit denial, safe Unicode normalization, stale/no-op versions, edited marker and public original/current history without private identity");

    const answer = await b.request("/qna/actions", form({ operation: "answer", question_id: qid, body: "맥락 답변", answer_type: "opinion" })); assert.equal(message(answer), "answer_created");
    const aid = new URL(answer.headers.get("location")!).hash.replace("#answer-", "");
    await clearRate();
    assert.equal(message(await a.request("/qna/actions", form({ ...edit, expected_revision_id: second, body: "답변 후 보완" }))), "question_locked");
    const answeredForm = await (await a.request(`/qna/${qid}/edit`)).text(); assert.ok(!answeredForm.includes('name="preserve_topic"') && !answeredForm.includes('name="expected_revision_id"') && answeredForm.includes("수정하거나 삭제할 수 없습니다"));
    assert.equal(message(await a.request("/qna/actions", form({ ...edit, expected_revision_id: second, body: "답변 후 보완", preserve_topic: "confirmed" }))), "question_locked");
    const third = second;
    assert.equal(message(await a.request("/qna/actions", form({ operation: "delete_question", question_id: qid, expected_revision_id: third }))), "has_answers");
    assert.ok(!(await (await a.request(`/qna/${qid}/delete`)).text()).includes('name="operation" value="delete_question"'));
    const remove = await a.request("/qna/actions", form({ operation: "question", title: `삭제 HTTP ${f.tag}`, body: "답변 없음", category: "other" }));
    const deleteId = new URL(remove.headers.get("location")!).pathname.split("/").pop()!, deletionVersion = version(await (await a.request(`/qna/${deleteId}/delete`)).text());
    assert.equal(message(await b.request("/qna/actions", form({ operation: "delete_question", question_id: deleteId, expected_revision_id: deletionVersion }))), "forbidden");
    assert.equal(message(await a.request("/qna/actions", form({ operation: "delete_question", question_id: deleteId, expected_revision_id: deletionVersion }))), "question_deleted");
    assert.equal((await guest.request(`/qna/${deleteId}`)).status, 404); assert.equal((await guest.request(`/qna/${deleteId}/history`)).status, 404);
    pass("reply arriving after opening edit form locks editing, including legacy attestation; answered edit/delete forms absent; own unanswered delete removes detail/history and cross-author cannot delete");

    let av = version(await (await b.request(`/qna/${qid}/answers/${aid}/edit`)).text());
    const official = new FormData(); for (const [key, value] of Object.entries({ operation: "edit_answer", question_id: qid, answer_id: aid, expected_revision_id: av, body: "공식 답변으로 수정", answer_type: "official", source_description: "학사공지" })) official.set(key, value);
    const artifacts = async () => (await sql`select (select count(*)::int from qna_private.answer_revisions where answer_id=${aid}) revisions,
      (select count(*)::int from qna_private.evidence_uploads where author_account_id=${userB.account_id}) slots,
      (select count(*)::int from storage.objects where bucket_id in ('qna-evidence','qna-evidence-vault')) objects`)[0];
    const before = await artifacts();
    for (const invalid of invalidImages) { official.set("evidence", new File([invalid.bytes], "synthetic-invalid", { type: invalid.mimeType })); assert.ok(["invalid_input", "invalid_evidence"].includes(message(await b.request("/qna/actions", official)) ?? "")); assert.deepEqual(await artifacts(), before); }
    official.set("evidence", new File([png], "synthetic.png", { type: "image/png" })); assert.equal(message(await b.request("/qna/actions", official)), "answer_updated");
    av = version(await (await b.request(`/qna/${qid}/answers/${aid}/edit`)).text()); const pngRevision = av;
    official.set("expected_revision_id", av); official.set("source_description", "교체 출처"); official.set("evidence", new File([jpeg], "synthetic.jpg", { type: "image/jpeg" }));
    assert.equal(message(await b.request("/qna/actions", official)), "answer_updated");
    av = version(await (await b.request(`/qna/${qid}/answers/${aid}/edit`)).text()); const jpegRevision = av;
    assert.equal(message(await b.request("/qna/actions", form({ operation: "edit_answer", question_id: qid, answer_id: aid, expected_revision_id: av, body: "직접 경험으로 수정", answer_type: "experience", experience_period: "2026-2학기" }))), "answer_updated");
    for (const [revision, bytes, mime] of [[pngRevision, png, "image/png"], [jpegRevision, jpeg, "image/jpeg"]] as const) {
      const image = await guest.request(`/qna/evidence/${aid}?revision=${revision}`); assert.equal(image.status, 200); assert.equal(image.headers.get("content-type"), mime); assert.equal(image.headers.get("x-content-type-options"), "nosniff"); assert.deepEqual(new Uint8Array(await image.arrayBuffer()), bytes);
    }
    assert.equal((await guest.request(`/qna/evidence/${aid}`)).status, 404);
    await sql`insert into qna_private.answers(question_id,author_account_id,author_nickname,author_cohort,body,answer_type)
      select ${qid},${userB.account_id},${userB.nickname},26,'새 페이지 답변 '||n,'opinion' from generate_series(1,21)n`;
    av = version(await (await b.request(`/qna/${qid}/answers/${aid}/edit`)).text());
    const oldEdit = await b.request("/qna/actions", form({ operation: "edit_answer", question_id: qid, answer_id: aid, expected_revision_id: av, body: "페이지 2 답변 수정", answer_type: "experience", experience_period: "2026-2학기" }));
    const returnUrl = new URL(oldEdit.headers.get("location")!);
    assert.equal(returnUrl.searchParams.get("answers"), "2"); assert.equal(returnUrl.hash, `#answer-${aid}`);
    assert.ok((await (await guest.request(returnUrl.pathname + returnUrl.search)).text()).includes(`id="answer-${aid}"`));
    assert.ok((await (await guest.request(`/qna/${qid}/answers/${aid}/history`)).text()).includes(`?answers=2#answer-${aid}`));
    assert.equal((await guest.request(`/qna/evidence/${aid}?revision=${initial}`)).status, 404);
    assert.equal((await guest.request(`/qna/evidence/${aid}?revision=${pngRevision}&revision=${jpegRevision}`)).status, 404);
    const answerHistory = await (await guest.request(`/qna/${qid}/answers/${aid}/history`)).text(); assert.ok(answerHistory.includes("개인 의견") && answerHistory.includes("공식자료 기반") && answerHistory.includes("직접 경험") && answerHistory.includes(pngRevision) && answerHistory.includes(jpegRevision));
    assert.equal((await guest.request(`/qna/${deleteId}/answers/${aid}/history`)).status, 404);
    assert.equal((await guest.request(`/qna/${deleteId}/answers/${aid}/edit`)).status, 404);
    pass("actual multipart answer evidence transitions and corrupt-image compensation, historical exact PNG/JPEG bytes/MIME/nosniff, current/wrong/duplicate revision isolation, parent-matching history/edit routes");

    for (let n = 0; n < 43; n++) await sql`update qna_private.questions set body=${`페이지 본문 ${n}`} where question_id=${qid}`;
    const pages = await Promise.all([1, 2, 3].map(async p => (await guest.request(`/qna/${qid}/history?page=${p}`)).text()));
    assert.deepEqual(pages.map(h => (h.match(/<strong>버전 /g) ?? []).length), [20, 20, 5]);
    assert.equal((await guest.request(`/qna/${qid}/history?page=0`)).status, 404);
    const content = `<script>window.__qna_revision_xss=1</script><img src=x onerror="window.__qna_revision_xss=2">`;
    await sql`update qna_private.questions set body=${content} where question_id=${qid}`;
    const inert = await (await guest.request(`/qna/${qid}/history`)).text(); assert.ok(inert.includes("&lt;script&gt;")); assert.ok(!inert.includes(content));
    const latest = (await sql`select revision_id from qna_private.questions where question_id=${qid}`)[0].revision_id;
    const denied = { ...edit, expected_revision_id: latest, preserve_topic: "confirmed" };
    await sql`update auth_private.operational_restrictions set restricted=true where account_id=${userA.account_id}`;
    assert.equal(message(await a.request("/qna/actions", form(denied))), "restricted");
    await sql`update auth_private.operational_restrictions set restricted=false where account_id=${userA.account_id}`;
    await sql`update auth_private.member_verifications set state='revoked' where account_id=${userA.account_id}`;
    assert.equal(message(await a.request("/qna/actions", form(denied))), "verification_required");
    await sql`update auth_private.member_verifications set state='verified' where account_id=${userA.account_id}`;
    const stale = browser(); for (const [k, v] of a.jar) stale.jar.set(k, v);
    const withdrawnResponse = await a.request("/auth/actions", form({ operation: "withdraw", confirm: "withdraw" })); assert.equal(message(withdrawnResponse), "withdrawn_done");
    assert.ok(["withdrawn", "unauthenticated"].includes(message(await stale.request("/qna/actions", form(denied))) ?? ""));
    const withdrawn = await (await guest.request(`/qna/${qid}/history`)).text(); assert.ok(withdrawn.includes("탈퇴됨") && withdrawn.includes(userA.nickname));
    pass("production 20/page history and invalid page 404, escaped stored XSS, restriction/revoke/stale withdrawn cookie denial and public withdrawal attribution");
    console.log(`PASS production Q&A revision HTTP suite: ${groups} groups`);
  } finally { await f.cleanup(); }
}
run().catch((error: unknown) => { const e = error as Error & { code?: string }; console.error(JSON.stringify({ result: "FAIL Q&A revision HTTP", errorClass: e.name, code: e.code, source: e.stack?.match(/revisions-http\.ts:\d+:\d+/)?.[0], sensitiveDetailsSuppressed: true })); process.exitCode = 1; });
