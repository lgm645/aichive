import assert from "node:assert/strict";
import test from "node:test";
import { databaseFixture, userA, userB } from "../auth/database-fixture";
import { myFeed } from "../../src/notices/feed";
import type { AccountClient } from "../../src/auth/account";

test("Personal feed joins only caller subscriptions with A/C versus B, bounded pages, filters, stable ties and explicit empty state", async () => {
  const { db, asUser } = await databaseFixture();
  try {
    for (const who of [userA, userB]) await asUser(who, tx => tx.query("select ensure_my_account()"));
    await db.exec("delete from notice_private.subscriptions");
    const sub = (who: string, source: string, flag = true) => asUser(who, tx => tx.query("select set_my_notice_subscription($1,$2)", [source, flag]));
    await sub(userA, "see"); await sub(userA, "seeai"); await sub(userB, "cse");
    await db.exec("insert into notices(id,source_id,source_name,category,title,url,external_id,published_at,first_seen_at) select s||':'||lpad(i::text,2,'0'),s,'ignored','학사','한글 장학 공지 '||i,'https://example.invalid/'||i,i::text,'2026-01-02Z','2026-01-03Z' from unnest(array['see','seeai','cse']) s cross join generate_series(1,31) i");
    const feed = async (who: string | null, page = 1, source: string | null = null, q = "") => (await asUser(who, tx => tx.query<{ value: any }>("select list_my_notice_feed(p_page=>$1,p_source_id=>$2,p_query=>$3) value", [page, source, q]))).rows[0].value;
    const a1 = await feed(userA), a2 = await feed(userA, 2), b = await feed(userB);
    assert.equal(a1.notices.length, 50); assert.equal(a1.has_more, true); assert.equal(a2.notices.length, 12); assert.equal(a2.has_more, false);
    const ids = [...a1.notices, ...a2.notices].map(n => n.notice_id);
    assert.equal(new Set(ids).size, 62); assert.deepEqual(ids, [...ids].sort().reverse());
    assert.deepEqual([...new Set(a1.notices.map((n: any) => n.source.source_id))].sort(), ["see", "seeai"]);
    assert.ok(b.notices.every((n: any) => n.source.source_id === "cse")); assert.equal(b.notices.length, 31);
    assert.equal((await feed(userA, 1, "cse")).notices.length, 0);
    assert.equal((await feed(userA, 1, "see", "장학 공지 31")).notices.length, 1);
    assert.equal((await feed(userA, 1, "see", "한글장학 공지31")).notices[0].notice_id, "see:31");
    await db.exec("update notices set title=E'한국장학재단\\t공지' where id='see:31'");
    const publicResult = await asUser(null, tx => tx.query<{ value: { notices: { notice_id: string }[] } }>(
      "select list_public_notice_feed(p_query=>$1) value", ["한국 장학 재단 공지"]));
    assert.deepEqual(publicResult.rows[0].value.notices.map(notice => notice.notice_id), ["see:31"]);
    await sub(userA, "see", false); assert.ok((await feed(userA)).notices.every((n: any) => n.source.source_id === "seeai"));
    await sub(userA, "cse"); assert.deepEqual([...new Set((await feed(userA)).notices.map((n: any) => n.source.source_id))].sort(), ["cse", "seeai"]);
    await db.exec("update notice_sources set state='paused' where source_id='seeai'");
    assert.ok((await feed(userA, 1, "seeai")).notices.every((n: any) => n.source.state === "paused"));
    await sub(userA, "cse", false); await sub(userA, "seeai", false);
    const empty = await feed(userA); assert.equal(empty.notices.length, 0); assert.equal(empty.has_subscriptions, false);
    assert.equal((await feed(userB)).notices.length, 31);
    assert.equal((await asUser(null, tx => tx.query<{ value: any }>("select list_public_notice_feed() value"))).rows[0].value.notices.length, 50);
    await assert.rejects(feed(null), /permission denied/);
    await assert.rejects(asUser(userB, tx => tx.query("select list_my_notice_feed(p_account_id=>gen_random_uuid())")), /does not exist/);
    await asUser(userB, tx => tx.query("select withdraw_my_account()"));
    await assert.rejects(feed(userB), /Account withdrawn/);
  } finally { await db.close(); }
});

test("Personal feed service derives identity and refuses owner fields or unbounded pagination", async () => {
  const calls: { name: string; args: unknown }[] = [];
  const account = { account_id: userA, lifecycle: "active", member_verification: "unverified", verified_cohort: null };
  const client = { auth: { getUser: async () => ({ data: { user: { id: userA, email_confirmed_at: "2026-01-01Z" } }, error: null }) }, rpc: async (name: string, args: unknown) => {
    if (name === "ensure_my_account") return { data: account, error: null }; calls.push({ name, args });
    return { data: { notices: [], page: 1, page_size: 50, has_more: false, has_subscriptions: false }, error: null };
  } } as unknown as AccountClient;
  assert.equal((await myFeed(client)).has_subscriptions, false);
  assert.deepEqual(calls, [{ name: "list_my_notice_feed", args: { p_source_id: null, p_category: null, p_query: "", p_page: 1, p_limit: 50 } }]);
  await assert.rejects(myFeed(client, { account_id: userB } as never), /invalid_input/);
  for (const page of [0, -1, 10001, 1.5, "Infinity", "1e8"]) await assert.rejects(myFeed(client, { page }), /invalid_input/);
  assert.equal(calls.length, 1);
  await myFeed(client, { limit: "30", page: "2" });
  await myFeed(client, { limit: "999" });
  assert.deepEqual(calls.slice(1).map(({ args }) => {
    const { p_page, p_limit } = args as { p_page: number; p_limit: number };
    return [p_page, p_limit];
  }), [[2, 30], [1, 20]]);
});
