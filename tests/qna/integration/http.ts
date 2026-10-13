import assert from "node:assert/strict";
import { createServerClient } from "@supabase/ssr";
import { qnaFixtures, png, jpeg, invalidImages } from "./fixture";

async function run() {
  const f = await qnaFixtures(), { users: [userA, userB, userU], target, sql } = f;
  let groups = 0; const pass = (name: string) => { groups++; console.log("PASS actual Q&A HTTP: " + name); };
  const browser = () => {
    const jar = new Map<string, string>();
    const sdk = createServerClient(target.url, target.key, { cookies: { getAll: () => [...jar].map(([name, value]) => ({ name, value })), setAll: values => { for (const value of values) if (value.options.maxAge === 0) jar.delete(value.name); else jar.set(value.name, value.value); } } });
    const request = async (path: string, body?: URLSearchParams | FormData | string, origin = target.origin, type?: string) => {
      const response = await fetch(new URL(path, target.origin), { redirect: "manual", method: body !== undefined ? "POST" : "GET", signal: AbortSignal.timeout(20000),
        headers: { Cookie: [...jar].map(([name, value]) => `${name}=${encodeURIComponent(value)}`).join("; "), ...(body !== undefined ? { Origin: origin } : {}), ...(type ? { "Content-Type": type } : {}) }, body });
      for (const raw of response.headers.getSetCookie()) { const pair = raw.split(";", 1)[0], split = pair.indexOf("="), name = pair.slice(0, split), value = decodeURIComponent(pair.slice(split + 1)); if (!value || /max-age=0(?:;|$)/i.test(raw)) jar.delete(name); else jar.set(name, value); }
      assert.match(response.headers.get("cache-control") ?? "", /private/); assert.match(response.headers.get("cache-control") ?? "", /no-store/);
      if (response.headers.has("location")) assert.equal(new URL(response.headers.get("location")!).origin, target.origin);
      return response;
    };
    return { jar, sdk, request };
  };
  const a = browser(), b = browser(), u = browser(), guest = browser();
  const form = (fields: Record<string, string>) => new URLSearchParams(fields);
  const message = (response: Response) => new URL(response.headers.get("location")!, target.origin).searchParams.get("message");
  try {
    await sql`update auth_private.member_verifications set state='verified',verified_cohort=26 where account_id=any(${[userA.account_id, userB.account_id]}::uuid[])`;
    for (const [ctx, user] of [[a, userA], [b, userB], [u, userU]] as const) {
      const login=await ctx.request("/auth/actions",form({operation:"login",email:user.email,password:f.password,next:"/qna"}));
      assert.equal(login.status,303);assert.equal(new URL(login.headers.get('location')!).pathname,'/qna');
    }
    const question = { operation: "question", title: `HTTP 질문 ${f.tag}`, body: "한글 본문", category: "academic" };
    assert.equal(message(await guest.request("/qna/actions", form(question))), "unauthenticated");
    assert.equal(message(await u.request("/qna/actions", form(question))), "verification_required");
    const created = await a.request("/qna/actions", form(question)); assert.equal(message(created), "question_created");
    const qid = new URL(created.headers.get("location")!).pathname.split("/").pop()!;
    const guestHtml = await (await guest.request(`/qna/${qid}`)).text(); assert.ok(guestHtml.includes(question.title));
    assert.ok(!guestHtml.includes(userA.account_id) && !guestHtml.includes(userA.id) && !guestHtml.includes(userA.email));
    pass("native Next login cookies; guest/unverified POST deny with clear result, verified question and guest detail; all responses private/no-store");

    const answer = { operation: "answer", question_id: qid, body: "HTTP 답변", answer_type: "opinion" };
    assert.equal(message(await b.request("/qna/actions", form(answer))), "answer_created");
    for (const op of [question, answer]) {
      assert.equal(message(await a.request("/qna/actions", form({ ...op, account_id: userB.account_id }))), "invalid_input");
      assert.equal(message(await a.request("/qna/actions", form(op), "http://example.invalid")), "forbidden");
      assert.equal(message(await a.request("/qna/actions", JSON.stringify(op), target.origin, "application/json")), "invalid_input");
    }
    for (const body of ["operation=question&title=x&title=y&body=z&category=academic", "operation=question&title=x&body=%C0%AF&category=academic", "operation=question&title=x&body=" + "x".repeat(262144) + "&category=academic"]) assert.equal(message(await a.request("/qna/actions", body, target.origin, "application/x-www-form-urlencoded")), "invalid_input");
    assert.equal((await sql`select count(*)::int n from qna_private.questions where author_account_id=${userA.account_id}`)[0].n, 1);
    assert.equal((await sql`select count(*)::int n from qna_private.answers where question_id=${qid}`)[0].n, 1);
    pass("actual route rejects cross-origin, forged/unknown/duplicate fields, malformed UTF-8, JSON and oversized body without extra rows");

    const image = new FormData(); for (const [key, value] of Object.entries({ ...answer, answer_type: "official", source_description: "학교 학사공지" })) image.set(key, value);
    const artifacts = async () => (await sql`select
      (select count(*)::int from qna_private.answers where question_id=${qid}) answers,
      (select count(*)::int from qna_private.evidence_uploads where author_account_id=${userB.account_id}) slots,
      (select count(*)::int from qna_private.answers where question_id=${qid} and evidence_upload_id is not null) relations,
      (select count(*)::int from storage.objects where bucket_id in ('qna-evidence','qna-evidence-vault')) objects`)[0];
    const beforeInvalid = await artifacts();
    for (const invalid of invalidImages) {
      image.set("evidence", new File([invalid.bytes], "synthetic-invalid", { type: invalid.mimeType }));
      const rejected = await b.request("/qna/actions", image);
      assert.equal(rejected.status, 303); assert.ok(["invalid_input", "invalid_evidence"].includes(message(rejected) ?? ""), invalid.name);
      assert.deepEqual(await artifacts(), beforeInvalid, invalid.name);
    }
    pass("actual corrupt/signature-only/truncated PNG/JPEG and MIME mismatch POST denial; answer/evidence relation/slot/Storage object counts unchanged");
    image.set("evidence", new File([png], "synthetic.png", { type: "image/png" }));
    const official = await b.request("/qna/actions", image); assert.equal(message(official), "answer_created");
    const aid = new URL(official.headers.get("location")!).hash.replace("#answer-", "");
    const read = await guest.request(`/qna/evidence/${aid}`); assert.equal(read.status, 200); assert.equal(read.headers.get("content-type"), "image/png"); assert.equal(read.headers.get("x-content-type-options"), "nosniff"); assert.deepEqual(new Uint8Array(await read.arrayBuffer()), png);
    image.set("evidence", new File([jpeg], "synthetic.jpg", { type: "image/jpeg" }));
    const jpg = await b.request("/qna/actions", image); assert.equal(message(jpg), "answer_created");
    const jid = new URL(jpg.headers.get("location")!).hash.replace("#answer-", "");
    const jpegRead = await guest.request(`/qna/evidence/${jid}`); assert.equal(jpegRead.status, 200); assert.equal(jpegRead.headers.get("content-type"), "image/jpeg"); assert.deepEqual(new Uint8Array(await jpegRead.arrayBuffer()), jpeg);
    assert.equal((await guest.request(`/qna/evidence/${userA.account_id}`)).status, 404);
    image.set("evidence", new File(["<svg onload=alert(1)>"], "fake.png", { type: "image/png" })); assert.equal(message(await b.request("/qna/actions", image)), "invalid_input");
    pass("actual multipart official PNG/JPEG, exact original public bytes/MIME and nosniff; wrong identifier and MIME/magic spoof denied");

    const session = (await a.sdk.auth.getSession()).data.session; assert.ok(session);
    const prefix = `sb-${new URL(target.url).hostname.split(".")[0]}-auth-token`;
    for (const name of [...a.jar.keys()]) if (name === prefix || name.startsWith(`${prefix}.`)) a.jar.delete(name);
    const encoded = "base64-" + Buffer.from(JSON.stringify({ ...session, expires_at: 1 })).toString("base64url");
    for (let i = 0; i * 3180 < encoded.length; i++) a.jar.set(encoded.length <= 3180 ? prefix : `${prefix}.${i}`, encoded.slice(i * 3180, (i + 1) * 3180));
    const refreshed = await a.request(`/qna/${qid}`); assert.ok((await refreshed.text()).includes("내가 작성함")); assert.ok(refreshed.headers.getSetCookie().some(cookie => cookie.startsWith(prefix)));
    assert.notEqual((await a.sdk.auth.getSession()).data.session?.refresh_token, session.refresh_token);
    const stale = browser(); for (const [name, value] of a.jar) stale.jar.set(name, value);
    assert.equal(new URL((await a.request("/auth/actions", form({ operation: "withdraw", confirm: "withdraw" }))).headers.get("location")!).searchParams.get("message"), "withdrawn_done");
    const denied = message(await stale.request("/qna/actions", form(answer))); assert.ok(["withdrawn", "unauthenticated"].includes(denied ?? ""));
    assert.ok((await (await guest.request(`/qna/${qid}`)).text()).includes("탈퇴됨"));
    pass("Q&A scoped proxy actually rotates provider refresh token and persists response cookies; withdrawal denies stale POST and preserves public content");
    console.log(`PASS actual isolated Q&A HTTP suite: ${groups} groups`);
  } finally { await f.cleanup(); }
}
run().catch((error: unknown) => { const e = error as Error & { code?: string }; console.error(JSON.stringify({ result: "FAIL actual Q&A HTTP", errorClass: e.name, code: e.code, source: e.stack?.match(/http\.ts:\d+:\d+/)?.[0], sensitiveDetailsSuppressed: true })); process.exitCode = 1; });
