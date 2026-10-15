import assert from "node:assert/strict";
import test from "node:test";
import type { AccountClient } from "../../src/auth/account";
import { sourceDetail, publicFeed } from "../../src/notices/read";
import { mySource, setSubscription } from "../../src/notices/subscriptions";
import { myFeed } from "../../src/notices/feed";
import { manageSource, reviewRequest, setDefaults } from "../../src/notices/management";
import { userA } from "../auth/database-fixture";

test("Every source-ID service boundary preserves distinct Unicode, spaces, case and compatibility characters in RPC arguments", async () => {
  const calls: { name: string; args: Record<string, unknown> }[] = [];
  const client = { auth: { getUser: async () => ({ data: { user: { id: userA, email_confirmed_at: "2026-01-01Z" } }, error: null }) }, rpc: async (name: string, args: Record<string, unknown> = {}) => {
    if (name === "ensure_my_account") return { data: { account_id: userA, lifecycle: "active", member_verification: "unverified", verified_cohort: null }, error: null };
    if (name === "my_notice_access") return { data: { can_request: false, can_view_requests: true, can_manage: true }, error: null };
    calls.push({ name, args });
    const source = { source_id: args.p_source_id, display_name: "Source", description: "", category: "학사", state: "active", public_url: null, subscribed: false };
    const data = name === "set_my_notice_subscription" ? true : name === "set_notice_default_sources" ? args.p_source_ids
      : name.includes("feed") ? { notices: [], page: 1, page_size: 50, has_more: false, has_subscriptions: false }
      : name === "review_notice_source_request" ? { request_id: userA, name: "Request", state: "supported", created_at: "2026-01-01Z", public_reason: "등록", source_id: args.p_source_id, own: false, requester_cancelled: false } : source;
    return { data, error: null };
  } } as unknown as AccountClient;
  for (const id of ["가", "가", " Source ", "SOURCE", "Ｓource", "source:literal%2F", "source:a/b"]) {
    calls.length = 0;
    await sourceDetail(client, id); await mySource(client, id);
    await setSubscription(client, { source_id: id, subscribed: true }); await setSubscription(client, { source_id: id, subscribed: false });
    await publicFeed(client, { source: id }); await myFeed(client, { source: id });
    await manageSource(client, {...saved, source_id: id, display_name: "  가  ", public_url: null, description: "설명", category: "학사", state: "active", reason: "정비" });
    await reviewRequest(client, {...saved, request_id: userA, state: "supported", source_id: id, public_reason: "등록" });
    await setDefaults(client, {...saved, source_ids: [id], reason: "기본" });
    assert.equal(calls.length, 9);
    for (const call of calls) assert.deepEqual(call.name === "set_notice_default_sources" ? call.args.p_source_ids : call.args.p_source_id, call.name === "set_notice_default_sources" ? [id] : id);
    assert.equal(calls.find(c => c.name === "manage_notice_source")!.args.p_display_name, "가", "Human display text still normalizes and trims");
  }
  assert.deepEqual(await setDefaults(client, {...saved, source_ids: ["가", "가"], reason: "기본" }), ["가", "가"]);
});

const saved={expected_grant_version:userA,expected_restriction_version:userA,expected_resource_version:userA};
