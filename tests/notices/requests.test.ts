import { freshAdminSQL } from "../auth/admin-form-fixture";
import assert from "node:assert/strict";
import test from "node:test";
import { databaseFixture, userA, userB, unconfirmed } from "../auth/database-fixture";
import { createRequest, requestDTO } from "../../src/notices/requests";
import type { AccountClient } from "../../src/auth/account";
import { multiline } from "../../src/notices/validation";

test("Source requests require verification, remain metadata only, reject exact duplicates, conceal identity and support requester cancellation/withdrawal", async () => {
  const f = await databaseFixture();
  try {
    for (const u of [userA, userB]) await f.asUser(u, tx => tx.query("select ensure_my_account()"));
    const create = (who: string, url: string) => f.asUser(who, tx => tx.query<{ value: any }>("select create_notice_source_request('새 한국어 공지',$1,E'학사 안내\n필요','참고') value", [url]));
    await assert.rejects(create(userA, "https://example.invalid/board"), /Verified unrestricted/);
    await assert.rejects(f.asUser(userA, tx => tx.query("select list_notice_source_requests()")), /Access required/);
    await f.db.exec("update auth_private.member_verifications set state='verified'");
    await f.db.query("update auth_private.operational_restrictions set restricted=true where account_id=(select account_id from auth_private.accounts where auth_user_id=$1)", [userA]);
    await assert.rejects(create(userA, "https://example.invalid/board"), /Verified unrestricted/);
    await f.db.exec("update auth_private.operational_restrictions set restricted=false");
    for (const url of ["file:///etc/passwd", "ftp://example.invalid/a", "javascript:alert(1)", "https://u:p@example.invalid/"]) await assert.rejects(create(userA, url), /Invalid URL/);
    const a = (await create(userA, "http://127.0.0.1/private")).rows[0].value; // Stored only; no server network API exists here.
    await assert.rejects(create(userB, "http://127.0.0.1/private#again"), /duplicate key/);
    await assert.rejects(create(userA, "https://see.knu.ac.kr/content/board/notice.html"), /Already registered/);
    const list = (who: string) => f.asUser(who, tx => tx.query<{ value: any }>("select list_notice_source_requests() value"));
    const other = (await list(userB)).rows[0].value.requests[0];
    assert.equal(other.own, false); assert.equal(Object.hasOwn(other, "url"), false); assert.equal(Object.hasOwn(other, "reason"), false);
    assert.ok(!/requester_id|account_id|auth_user_id|nickname|email|cohort/.test(JSON.stringify(other)));
    await assert.rejects(f.asUser(userB, tx => tx.query("select cancel_my_notice_source_request($1)", [a.request_id])), /Request missing/);
    for (let i = 0; i < 2; i++) await f.asUser(userA, tx => tx.query("select cancel_my_notice_source_request($1)", [a.request_id]));
    assert.equal((await list(userB)).rows[0].value.requests.length, 0);
    const b = (await create(userA, "http://169.254.169.254/latest/meta-data/")).rows[0].value;
    await f.asUser(userA, tx => tx.query("select withdraw_my_account()"));
    const retained = (await list(userB)).rows[0].value.requests.find((r: any) => r.request_id === b.request_id);
    assert.equal(retained.state, "reviewing"); assert.equal(retained.own, false);
    assert.equal((await f.db.query<{ requester_id: string | null }>("select requester_id from notice_private.source_requests where request_id=$1", [b.request_id])).rows[0].requester_id, null);
    await assert.rejects(create(userA, "https://example.invalid/withdrawn"), /Account withdrawn/);
    for (const table of ["source_requests", "source_audit"]) await assert.rejects(f.asUser(userB, tx => tx.query(`select * from notice_private.${table}`)), /permission denied/);
    assert.equal((await f.db.query("select * from notice_private.collectors")).rows.length, 11);
  } finally { await f.db.close(); }
});

test("Only source capability can review/manage; planned cancellation retains decision, supported requires trusted registration, defaults affect future accounts only", async () => {
  const f = await databaseFixture();
  try {
    for (const u of [userA, userB]) await f.asUser(u, tx => tx.query("select ensure_my_account()"));
    await f.db.query("update auth_private.member_verifications set state='verified' where account_id=(select account_id from auth_private.accounts where auth_user_id=$1)", [userA]);
    const request = (await f.asUser(userA, tx => tx.query<{ value: any }>("select create_notice_source_request('지원 후보','https://example.invalid/candidate','지속 공지 필요') value"))).rows[0].value;
    await f.db.query("insert into auth_private.account_capabilities select account_id,c from auth_private.accounts cross join unnest(array['admin','verification_reviewer']) c where auth_user_id=$1", [userB]);
    const review = (state: string, reason = "검토 결과", source: string | null = null) => f.asUser(userB, tx => tx.query<{ value: any }>(freshAdminSQL("select review_notice_source_request($1,$2,$3,$4) value"), [request.request_id, state, reason, source]));
    await assert.rejects(review("planned"), /Capability required/);
    await assert.rejects(f.asUser(userB, tx => tx.query(freshAdminSQL("select set_notice_default_sources(array['cse'],'변경')"))), /Capability required/);
    await f.db.query("insert into auth_private.account_capabilities select account_id,'notice_source_manager' from auth_private.accounts where auth_user_id=$1", [userB]);
    assert.equal((await f.asUser(userB, tx => tx.query<{ value: any }>("select my_notice_access() value"))).rows[0].value.can_manage, true);
    await assert.rejects(review("supported", "등록", "cse"), /Invalid transition/);
    await assert.rejects(review("rejected", ""), /Invalid input/);
    await review("planned");
    await f.asUser(userA, tx => tx.query("select cancel_my_notice_source_request($1)", [request.request_id]));
    await f.asUser(userA, tx => tx.query("select cancel_my_notice_source_request($1)", [request.request_id]));
    assert.equal((await f.db.query<{ state: string }>("select state from notice_private.source_requests where request_id=$1", [request.request_id])).rows[0].state, "planned");
    await f.db.exec("insert into notice_sources(source_id,display_name,category,state) values('unregistered','미등록','소식','active')");
    await assert.rejects(review("supported", "준비", "unregistered"), /Registered active/);
    const manage = (state: string) => f.asUser(userB, tx => tx.query(freshAdminSQL("select manage_notice_source('cse','컴퓨터학부 새 이름','http://127.0.0.1/metadata','설명','소식',$1,'정비')"), [state]));
    await manage("paused"); await assert.rejects(review("supported", "등록", "cse"), /Registered active/);
    await manage("active"); await review("supported", "실제 등록 확인", "cse");
    assert.equal((await f.asUser(userA, tx => tx.query<{ value: any }>("select get_my_notice_source('cse') value"))).rows[0].value.subscribed, false);
    assert.equal((await f.db.query<{ public_url: string }>("select public_url from notice_sources where source_id='cse'")).rows[0].public_url, "http://127.0.0.1/metadata");
    await assert.rejects(f.asUser(userA, tx => tx.query(freshAdminSQL("select manage_notice_source('cse','x',null,'','소식','active','이유')"))), /Capability required/);
    await assert.rejects(f.asUser(userB, tx => tx.query(freshAdminSQL("select manage_notice_source('unregistered','x',null,'','소식','active','이유')"))), /Collector registration/);
    await f.asUser(userB, tx => tx.query(freshAdminSQL("select set_notice_default_sources(array['cse'],'신규 회원용')")));
    assert.equal((await f.asUser(userA, tx => tx.query<{ value: any }>("select list_my_notice_sources() value"))).rows[0].value.sources.length, 4);
    await f.db.query("update auth.users set email_confirmed_at=now() where id=$1", [unconfirmed]);
    await f.asUser(unconfirmed, tx => tx.query("select ensure_my_account()"));
    assert.deepEqual((await f.asUser(unconfirmed, tx => tx.query<{ value: any }>("select list_my_notice_sources() value"))).rows[0].value.sources.map((s: any) => s.source_id), ["cse"]);
    await assert.rejects(f.asUser(userB, tx => tx.query(freshAdminSQL("select set_notice_default_sources(array['cse','cse'],'변경')"))), /Invalid defaults/);
    assert.ok((await f.db.query("select * from notice_private.source_audit")).rows.length >= 5);
    await f.db.query("delete from auth_private.account_capabilities where capability='notice_source_manager'");
    await assert.rejects(review("rejected"), /Capability required/);
  } finally { await f.db.close(); }
});

test("Request DTO and multiline text are explicit safe fields; stored markup stays inert text", () => {
  const data = requestDTO({ request_id: userA, name: '<img src=x onerror="alert(1)">', state: "rejected", created_at: "2026-01-01Z", public_reason: "반려", source_id: null, own: false, requester_cancelled: false, requester_id: userB, email: "private@example.invalid" });
  assert.equal(data.name, '<img src=x onerror="alert(1)">'); assert.equal(Object.hasOwn(data, "requester_id"), false); assert.equal(Object.hasOwn(data, "email"), false);
  assert.equal(multiline("한글\r\n장학\t이유", 20), "한글\n장학\t이유");
  for (const value of ["x\u0000", "x\u202e", "x\ud800", "x".repeat(1001)]) assert.throws(() => multiline(value, 1000), /invalid_input/);
});

test("Source request form values use HTTPS for bare domains and keep the existing DB duplicate key", async () => {
  const f = await databaseFixture();
  try {
    await f.asUser(userA, tx => tx.query("select ensure_my_account()"));
    await f.db.exec("update auth_private.member_verifications set state='verified'");
    const client = {
      auth: { getUser: async () => ({ data: { user: { id: userA, email_confirmed_at: "2026-01-01Z" } }, error: null }) },
      rpc: async (name: string, args?: Record<string, unknown>) => {
        if (name === "ensure_my_account" || name === "my_notice_access")
          return { data: (await f.asUser(userA, tx => tx.query<{ value: unknown }>(`select ${name}() value`))).rows[0].value };
        assert.equal(name, "create_notice_source_request");
        try {
          return { data: (await f.asUser(userA, tx => tx.query<{ value: unknown }>("select create_notice_source_request($1,$2,$3,$4) value",
            [args?.p_name, args?.p_url, args?.p_reason, args?.p_notes]))).rows[0].value };
        } catch (error) { return { error }; }
      },
    } as unknown as AccountClient;
    const request = (url: string) => createRequest(client, { name: "새 출처", reason: "새 공지", url });
    for (const invalid of ["//www.naver.com", "javascript:alert(1)", "file:///etc/passwd", "https://u:p@example.invalid", "www.naver.com/white space"])
      await assert.rejects(request(invalid), /invalid_input/);
    const submitted = await request(" www.naver.com/notice?year=2026#recent ");
    assert.equal(submitted.url, "https://www.naver.com/notice?year=2026#recent");
    await assert.rejects(request("https://www.naver.com/notice?year=2026"), /duplicate_request/);
    assert.equal((await request("http://example.invalid/notices")).url, "http://example.invalid/notices");
  } finally { await f.db.close(); }
});
