import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import { databaseFixture, userA, userB } from "../auth/database-fixture";
import { pushEndpoint } from "../../src/activity/push-endpoint";

test("Activity RPCs enforce freshness, account isolation, visible single-level comments, recipients and push preferences", async () => {
  const f = await databaseFixture();
  try {
    const call = async <T>(who: string | null, expression: string, values: unknown[] = []) =>
      (await f.asUser(who, tx => tx.query<{ value: T }>("select " + expression + " as value", values))).rows[0].value;
    for (const [who, name] of [[userA, "질문작성자"], [userB, "답변작성자"]]) {
      await call(who, "public.ensure_my_account()");
      await call(who, "public.set_my_nickname($1)", [name]);
    }
    await f.db.exec("update auth_private.member_verifications set state='verified', verified_cohort=26");
    await f.db.exec(`insert into public.notices(id,source_id,source_name,category,title,url,external_id,published_at,first_seen_at)
      values ('test:new','knu-main','합성','학사','신규','https://example.invalid/1','new',null,now()),
        ('test:old','knu-main','합성','학사','이전','https://example.invalid/2','old',now()-interval '3 days',now())`);
    const q = await call<string>(userA, "public.create_qna_question('질문','내용','academic')");
    const reads = (who: string | null) => call(who, "public.get_my_activity_reads($1,$2)", [["test:new", "test:old"], [q]]);
    await call(userA, "public.mark_activity_read('notice','test:new')");
    await call(userA, "public.mark_activity_read('notice','test:old')");
    await call(userA, "public.mark_activity_read('question',$1)", [q]);
    await call(userB, "public.mark_activity_read('question',$1)", [q]);
    assert.deepEqual(await reads(userA), [{ kind: "notice", id: "test:new" }]);
    assert.deepEqual(await reads(userB), [{ kind: "question", id: q }]);
    await assert.rejects(reads(null), /permission denied/);
    await assert.rejects(f.asUser(userA, tx => tx.query("select * from activity_private.inbox")), /permission denied/);
    const endpoint = "https://fcm.googleapis.com/fcm/send/synthetic";
    await call(userA, "public.save_my_push_device($1,$2,$3,true)", [endpoint, "A".repeat(87), "A".repeat(22)]);
    assert.equal(await call(userA, "public.has_my_push_device($1)", [endpoint]), true);
    assert.equal(await call(userB, "public.has_my_push_device($1)", [endpoint]), false);
    await assert.rejects(call(userA, "public.save_my_push_device('https://localhost/private',$1,$2,true)", ["A".repeat(87), "A".repeat(22)]), /Invalid push device/);
    const a = await call<string>(userB, "public.create_qna_answer($1,'답변','opinion')", [q]);
    await call(userA, "public.create_qna_answer($1,'자기 답변','opinion')", [q]);
    const nonce = randomUUID();
    const comment = await call<string>(userA, "public.create_qna_comment($1,$2,'직접 댓글',$3)", [q, a, nonce]);
    assert.equal(await call(userA, "public.create_qna_comment($1,$2,'직접 댓글',$3)", [q, a, nonce]), comment);
    await call(userB, "public.create_qna_comment($1,$2,'자기 댓글',$3)", [q, a, randomUUID()]);
    await assert.rejects(call(null, "public.create_qna_comment($1,$2,'거부',$3)", [q, a, randomUUID()]), /permission denied/);
    await assert.rejects(call(userA, "public.create_qna_comment($1,$2,'다른 질문',$3)", [randomUUID(), a, randomUUID()]), /Answer unavailable/);
    const inbox = (who: string) => call<{ items: { id: string; kind: string; comment_id: string | null; read: boolean }[] }>(who, "public.list_my_activity(1)");
    const answerAlert = (await inbox(userA)).items;
    const commentAlert = (await inbox(userB)).items;
    assert.deepEqual(answerAlert.map(row => row.kind), ["answer"]);
    assert.deepEqual(commentAlert.map(row => row.comment_id), [comment]);
    assert.deepEqual((await call<{ comments: { id: string }[] }>(null, "public.list_qna_comments($1,1,$2)", [a, comment])).comments.map(c => c.id).includes(comment), true);
    assert.equal((await call<Record<string, unknown[]>>(null, "public.preview_qna_comments($1)", [[a]]))[a].length, 2);
    await assert.rejects(call(userB, "public.read_my_activity($1)", [answerAlert[0].id]), /Notification unavailable/);
    const secret = "a".repeat(64);
    await f.db.query("insert into activity_private.worker values (true, sha256(convert_to($1, 'UTF8')))", [secret]);
    await assert.rejects(call(null, "public.claim_activity_push('bad')"), /Worker access denied/);
    const jobs = await call<{ id: string; claim: string; endpoint: string }[]>(null, "public.claim_activity_push($1)", [secret]);
    assert.equal(jobs.length, 1);
    assert.equal(jobs[0].endpoint, endpoint);
    assert.equal((await call<unknown[]>(null, "public.claim_activity_push($1)", [secret])).length, 0);
    await call(null, "public.finish_activity_push($1,$2,$3,'retry')", [secret, jobs[0].id, jobs[0].claim]);
    await call(userA, "public.set_my_push_settings(false,null)");
    assert.deepEqual(await call(userA, "public.get_my_push_settings()"), { answer: false, comment: true });
    assert.equal((await inbox(userA)).items.length, 1);
    await call(userA, "public.read_my_activity($1)", [answerAlert[0].id]);
    assert.equal((await inbox(userA)).items[0].read, true);
    assert.equal((await call<unknown[]>(null, "public.claim_activity_push($1)", [secret])).length, 0);
    await f.db.query("update qna_private.content_visibility set state='closing' where kind='question' and target_id=$1", [q]);
    assert.equal((await inbox(userB)).items.length, 0);
    assert.deepEqual(await call(null, "public.preview_qna_comments($1)", [[a]]), {});
    await assert.rejects(call(null, "public.list_qna_comments($1,1,null)", [a]), /Answer unavailable/);
    await assert.rejects(call(userA, "public.create_qna_comment($1,$2,'숨김',$3)", [q, a, randomUUID()]), /Content hidden/);
    await assert.rejects(call(userB, "public.delete_my_qna_comment($1,$2)", [comment, a]), /Comment unavailable/);
    await call(userA, "public.delete_my_qna_comment($1,$2)", [comment, a]);
  } finally { await f.db.close(); }
});

test("Push destination accepts browser providers and rejects arbitrary hosts, userinfo, ports and fragments", () => {
  for (const host of ["fcm.googleapis.com", "web.push.apple.com", "updates.push.services.mozilla.com"]) {
    assert.equal(pushEndpoint(`https://${host}/send/id`), `https://${host}/send/id`);
  }
  for (const input of ["http://fcm.googleapis.com/a", "https://fcm.googleapis.com.example.com/a", "https://user@fcm.googleapis.com/a",
    "https://fcm.googleapis.com:123/a", "https://localhost/a", "https://fcm.googleapis.com/a#private"]) assert.throws(() => pushEndpoint(input));
});
