import assert from "node:assert/strict";
import test from "node:test";
import { databaseFixture, userA, userB } from "../auth/database-fixture";
import { returnPath } from "../../src/auth/validation";
import { opaqueId, routeIdentifier } from "../../src/notices/validation";

test("Catalog filters active/all/owned subscriptions in SQL before pagination, preserving paused history without leaking another account", async () => {
  const f = await databaseFixture();
  try {
    for (const who of [userA, userB]) await f.asUser(who, tx => tx.query("select ensure_my_account()"));
    await f.db.exec("update notice_sources set state='paused' where source_id='see'; insert into notice_sources(source_id,display_name,category,display_order,state) select 'archived-'||i,'과거'||i,'학사',-i,'retired' from generate_series(1,55) i");
    const list = async (who: string, view: string, page = 1) => (await f.asUser(who, tx => tx.query<{ value: any }>("select list_my_notice_source_catalog(p_view=>$1,p_page=>$2) value", [view, page]))).rows[0].value;
    const active = await list(userA, "active"); assert.equal(active.sources.length, 10); assert.equal(active.has_more, false); assert.ok(active.sources.every((s: any) => s.state === "active"));
    const all1 = await list(userA, "all"), all2 = await list(userA, "all", 2); assert.equal(all1.sources.length, 50); assert.equal(all2.sources.length, 16); assert.equal(new Set([...all1.sources, ...all2.sources].map(s => s.source_id)).size, 66);
    const subscribed = await list(userA, "subscribed"); assert.equal(subscribed.sources.length, 4); assert.equal(subscribed.sources.find((s: any) => s.source_id === "see").state, "paused");
    await f.asUser(userA, tx => tx.query("select set_my_notice_subscription('cse',true)"));
    assert.equal((await list(userB, "subscribed")).sources.some((s: any) => s.source_id === "cse"), false);
    await assert.rejects(list(userA, "forged"), /Invalid view/);
    await assert.rejects(f.asUser(null, tx => tx.query("select list_my_notice_source_catalog()")), /permission denied/);
  } finally { await f.db.close(); }
});

test("Notice login returns are fixed local routes; queries/traversal/schemes/encoded delimiters cannot become a redirect", () => {
  for (const path of ["/notices", "/notices/all", "/notices/sources", "/notices/requests", "/notices/manage", "/notices/sources/knu-main"]) assert.equal(returnPath(path), path);
  for (const path of ["//evil.invalid/notices", "https://evil.invalid", "/notices/../account", "/notices/sources/%2f%2fevil", "/notices/sources/see?next=//evil", "/notices/sources/see#x", "/notices/sources/see\\evil"]) assert.equal(returnPath(path), "/account/profile");
});

test("Public catalog page boundaries remain deterministic, bounded and disjoint for 0/49/50/51/107 active rows", async () => {
  const f = await databaseFixture();
  try {
    await f.db.exec("update notice_sources set state='paused'; insert into notice_sources(source_id,display_name,category,display_order,state) select 'catalog-'||lpad(i::text,3,'0'),'한국어'||i,'학사',i,'paused' from generate_series(1,107) i");
    const list = async (page: number) => (await f.db.query<{ value: any }>("select list_notice_sources(p_page=>$1,p_limit=>50,p_active_only=>true) value", [page])).rows[0].value;
    for (const count of [0, 49, 50, 51, 107]) {
      await f.db.query("update notice_sources set state=case when source_id like 'catalog-%' and display_order <= $1 then 'active' else 'paused' end", [count]);
      const seen: string[] = [];
      for (let page = 1; page <= Math.max(1, Math.ceil(count / 50)); page++) {
        const result = await list(page), ids = result.sources.map((s: any) => s.source_id);
        assert.equal(ids.length, Math.min(50, Math.max(0, count - (page - 1) * 50)));
        assert.equal(result.has_more, count > page * 50); assert.deepEqual(await list(page), result); seen.push(...ids);
      }
      assert.equal(new Set(seen).size, count); assert.equal((await list(Math.ceil(count / 50) + 1)).sources.length, 0);
    }
    for (const page of [0, -1, 10001]) await assert.rejects(list(page), /Invalid pagination/);
  } finally { await f.db.close(); }
});

test("Route notice/source IDs decode once and retain opaque stored bytes, including colon, literal percent and decomposed Unicode", () => {
  for (const id of ["cse:123", "source:literal%", "source:literal%2F", "source:a/b+c=", "과거:가", "과거:가", " Source ", "ＳOURCE"]) { assert.equal(routeIdentifier(encodeURIComponent(id)), id); assert.equal(opaqueId(id), id); }
  assert.equal(routeIdentifier(encodeURIComponent(encodeURIComponent("source:a/b"))), encodeURIComponent("source:a/b"), "Double encoding never aliases a decoded ID");
  for (const id of ["%ZZ", "%C0%AF", "%00", "x".repeat(3073)]) assert.throws(() => routeIdentifier(id), /invalid_input/);
});
