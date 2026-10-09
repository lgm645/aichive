import assert from "node:assert/strict";
import test from "node:test";
import type { AccountClient } from "../../src/auth/account";
import { defaultSourceCatalog } from "../../src/notices/default-catalog";
import { filterCatalogPage, replaceVisibleSelection } from "../../src/notices/default-selection";
import { userA } from "../auth/database-fixture";

const choices = (ids: string[]) => ids.map(source_id => ({ source_id, display_name: "출처 " + source_id }));

test("Default selection survives page/filter changes and removing visible choices retains other pages", () => {
  const first = choices(["first", "hidden-by-search"]), second = choices(["second"]);
  let selected = replaceVisibleSelection([], first, ["first", "hidden-by-search"]).selection;
  selected = replaceVisibleSelection(selected, second, ["second"]).selection;
  assert.deepEqual(selected.map(s => s.source_id), ["first", "hidden-by-search", "second"]);
  selected = replaceVisibleSelection(selected, [first[0]], []).selection;
  assert.deepEqual(selected.map(s => s.source_id), ["hidden-by-search", "second"]);
  assert.deepEqual(replaceVisibleSelection(selected, second, []).selection, [first[1]]);
});

test("Paged choices retain exact comma, NFC/NFD, percent and 78-point astral IDs in repeated fields", () => {
  const ids = ["A,B", "가", "가", "literal%2F", "a".repeat(13) + "😀".repeat(65)];
  let selected = choices([]);
  for (const id of ids) selected = replaceVisibleSelection(selected, choices([id]), [id]).selection;
  const form = new URLSearchParams(selected.map(s => ["source_ids", s.source_id]));
  assert.deepEqual(form.getAll("source_ids"), ids);
  assert.deepEqual(replaceVisibleSelection(selected, [], []).selection, selected);
});

test("Selection cap preserves all 50 when a different page adds the 51st, then permits replacing one", () => {
  const page = choices(Array.from({ length: 50 }, (_, i) => String(i)));
  const selected = replaceVisibleSelection([], page, page.map(s => s.source_id)).selection;
  const extra = choices(["page-two"]), denied = replaceVisibleSelection(selected, extra, ["page-two"]);
  assert.equal(denied.limitReached, true); assert.equal(denied.selection, selected); assert.equal(selected.length, 50);
  const removed = replaceVisibleSelection(selected, [page[0]], []).selection;
  const allowed = replaceVisibleSelection(removed, extra, ["page-two"]);
  assert.equal(allowed.limitReached, false); assert.equal(allowed.selection.length, 50); assert.ok(allowed.selection.some(s => s.source_id === "page-two"));
});

test("Current-page name search handles Korean normalization while opaque ID search remains exact", () => {
  const entries = [{ source_id: "source-가", display_name: "한국어 장학" }, { source_id: "source-가", display_name: "Other" }];
  assert.deepEqual(filterCatalogPage(entries, "한국어"), [entries[0]]);
  assert.deepEqual(filterCatalogPage(entries, "source-가"), [entries[1]]);
  assert.deepEqual(filterCatalogPage(entries, "missing"), []);
  assert.deepEqual(filterCatalogPage(entries, ""), entries);
});

function catalogClient(canManage = true, loggedIn = true) {
  const calls: Record<string, unknown>[] = [];
  let count = 1;
  const client = { auth: { getUser: async () => ({ data: { user: loggedIn ? { email_confirmed_at: "2026-01-01Z" } : null }, error: null }) },
    rpc: async (name: string, args: Record<string, unknown> = {}) => {
      if (name === "ensure_my_account") return { data: { account_id: userA, lifecycle: "active", member_verification: "unverified", verified_cohort: null }, error: null };
      if (name === "my_notice_access") return { data: { can_request: false, can_view_requests: true, can_manage: canManage }, error: null };
      assert.equal(name, "list_notice_sources"); calls.push(args);
      return { data: { sources: Array.from({ length: count }, (_, i) => ({ source_id: `A,B-${i}`, display_name: "한국어", description: "", category: "학사", state: "active", public_url: null, crawler_config: "private" })), page: args.p_page, page_size: args.p_limit, has_more: true }, error: null };
    } } as unknown as AccountClient;
  return { client, calls, count: (value: number) => { count = value; } };
}

test("Manager catalog uses fixed active 50-row pages and emits only public metadata", async () => {
  const f = catalogClient();
  const result = await defaultSourceCatalog(f.client, new URLSearchParams("page=2"));
  assert.deepEqual(f.calls, [{ p_page: 2, p_limit: 50, p_active_only: true }]);
  assert.equal(result.sources[0].source_id, "A,B-0"); assert.equal(Object.hasOwn(result.sources[0], "crawler_config"), false);
  f.count(51); await assert.rejects(defaultSourceCatalog(f.client, new URLSearchParams()), /unavailable/);
});

test("Catalog query rejects invalid, duplicate, search, limit and forged authority fields before reading sources", async () => {
  const f = catalogClient();
  for (const value of ["page=0", "page=-1", "page=01", "page=1.5", "page=10001", "page=", "page=%C0%AF", "page=1&page=2", "limit=500", "q=search", "role=manager", "account_id=forged", "capability=notice_source_manager", "url=http://127.0.0.1"]) {
    await assert.rejects(defaultSourceCatalog(f.client, new URLSearchParams(value)), /invalid_input/);
  }
  assert.equal(f.calls.length, 0);
});

test("Catalog guests and ordinary members cannot use management reads or forge capabilities", async () => {
  for (const [manage, login, expected] of [[false, true, "forbidden"], [false, false, "unauthenticated"]] as const) {
    const f = catalogClient(manage, login);
    await assert.rejects(defaultSourceCatalog(f.client, new URLSearchParams("page=2")), new RegExp(expected)); assert.equal(f.calls.length, 0);
  }
});
