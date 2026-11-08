import assert from "node:assert/strict";
import test from "node:test";
import { actionResult } from "../../src/ui/action-result";
import { clearDrafts, draftEpochCookie, draftLifetime, draftStorageKey, readDraft, removeDraft, syncDraftEpoch, writeDraft } from "../../src/ui/draft-store";
import { isTimetableDraft } from "../../src/timetable/drafts";
import { isQuestionDraft } from "../../src/app/qna/question-draft";
import { restoreSearch, writeSearch } from "../../src/timetable/search-state";

test("catalog search recovery preserves workspace identity and bounded validated filters", () => {
  const url = new URL("https://aichive.example/timetable?year=2026&term=2&id=saved&q=자료&type=name&page=3&grade=2&grade=3#course-search-title");
  const restored = restoreSearch(url.searchParams);
  assert.equal(restored.filters.query, "자료"); assert.equal(restored.page, 3); assert.deepEqual(restored.filters.grades, ["2", "3"]);
  const updated = writeSearch(url, { ...restored.filters, query: "교수", keywordType: "instructor" }, 2026, "2", 1);
  assert.equal(updated.searchParams.get("id"), "saved"); assert.equal(updated.hash, "#course-search-title");
  assert.deepEqual(updated.searchParams.getAll("year"), ["2026"]); assert.equal(restoreSearch(updated.searchParams).filters.keywordType, "instructor");
  assert.throws(() => restoreSearch(new URLSearchParams("q=one&q=two")));
  assert.throws(() => restoreSearch(new URLSearchParams("time=999")));
});

test("action feedback distinguishes safe success, failure, pending moderation and foreign redirects", () => {
  const origin = "http://localhost:3100";
  assert.equal(actionResult(origin + "/qna/a?message=answer_created#answer-b", origin).ok, true);
  assert.equal(actionResult(origin + "/qna/moderation/a?message=moderation_waiting", origin).ok, true);
  assert.equal(actionResult(origin + "/account/verification/a?message=decided", origin).ok, true);
  for (const code of ["invalid_input", "conflict", "stale_admin_form", "unauthenticated", "invented_success"]) assert.equal(actionResult(origin + "/qna?message=" + code, origin).ok, false);
  assert.equal(actionResult("https://elsewhere.example/?message=answer_created", origin).ok, false);
  assert.equal(actionResult(origin + "/account/profile", origin).ok, true);
});

test("draft storage isolates accounts, expires and rejects malformed data without breaking editing", () => {
  const values = new Map<string, string>();
  const storage = { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value); }, removeItem: (key: string) => { values.delete(key); } };
  Object.defineProperty(globalThis, "sessionStorage", { value: storage, configurable: true });
  const valid = (value: unknown): value is { body: string } => !!value && typeof value === "object" && "body" in value && typeof value.body === "string";
  try {
    writeDraft("question", "account:a", { body: "내 질문" });
    assert.deepEqual(readDraft("question", "account:a", valid), { body: "내 질문" });
    assert.equal(readDraft("question", "account:b", valid), null);
    values.set(draftStorageKey("question", "account:a"), JSON.stringify({ expires: Date.now() - 1, value: { body: "expired" } }));
    assert.equal(readDraft("question", "account:a", valid), null);
    values.set(draftStorageKey("question", "account:a"), JSON.stringify({ expires: Date.now() + draftLifetime * 2, value: { body: "tampered" } }));
    assert.equal(readDraft("question", "account:a", valid), null);
    values.set(draftStorageKey("question", "account:a"), "{bad");
    assert.equal(readDraft("question", "account:a", valid), null);
    writeDraft("question", "account:a", { body: "new" }); removeDraft("question", "account:a");
    assert.equal(readDraft("question", "account:a", valid), null);
    Object.defineProperty(globalThis, "sessionStorage", { get() { throw new Error("storage denied"); }, configurable: true });
    assert.doesNotThrow(() => writeDraft("question", "a", {}));
    assert.equal(readDraft("question", "a", valid), null);
    assert.doesNotThrow(clearDrafts);
  } finally { Reflect.deleteProperty(globalThis, "sessionStorage"); }
});

test("draft validators reject malformed courses and attachments rather than trusting browser storage", () => {
  assert.equal(isTimetableDraft({ name: "새 시간표", selected: [], unknownCodes: [] }), true);
  assert.equal(isTimetableDraft({ name: "", selected: [], unknownCodes: [] }), true);
  assert.equal(isTimetableDraft({ name: " ".repeat(80), selected: [], unknownCodes: [] }), true);
  assert.equal(isTimetableDraft({ name: "x".repeat(81), selected: [], unknownCodes: [] }), false);
  assert.equal(isTimetableDraft({ name: "새 시간표", selected: [{ code: "forged" }], unknownCodes: [] }), false);
  assert.equal(isQuestionDraft({ title: "질문", body: "본문", category: "courses", attachments: [] }), true);
  assert.equal(isQuestionDraft({ title: "질문", body: "본문", category: "admin", attachments: [] }), false);
  assert.equal(isQuestionDraft({ title: "질문", body: "본문", category: "courses", attachments: [{ token: "forged" }] }), false);
});

test("a browser-wide logout marker invalidates older tabs and keeps new-scope drafts", () => {
  const values: Record<string, string> = {};
  Object.defineProperties(values, {
    getItem: { value: (key: string) => values[key] ?? null },
    setItem: { value: (key: string, value: string) => { values[key] = value; } },
    removeItem: { value: (key: string) => { delete values[key]; } },
  });
  const doc = { cookie: "" };
  Object.defineProperty(globalThis, "document", { value: doc, configurable: true });
  Object.defineProperty(globalThis, "sessionStorage", { value: values, configurable: true });
  const valid = (value: unknown): value is string => typeof value === "string";
  try {
    writeDraft("question", "account:a", "before logout");
    writeDraft("timetable:2026:1", "guest", "guest draft");
    const epoch = "cd45571c-33dc-4e64-8888-0123456789ab";
    doc.cookie = "other=1; " + draftEpochCookie + "=" + epoch;
    assert.equal(syncDraftEpoch(), epoch);
    assert.equal(values[draftStorageKey("question", "account:a")], undefined);
    assert.equal(values[draftStorageKey("timetable:2026:1", "guest")], undefined);
    writeDraft("question", "account:a", "stale tab");
    assert.equal(readDraft("question", "account:a", valid), null);
    const scope = "account:a:" + epoch;
    writeDraft("question", scope, "new session");
    assert.equal(readDraft("question", scope, valid), "new session");
  } finally {
    Reflect.deleteProperty(globalThis, "document");
    Reflect.deleteProperty(globalThis, "sessionStorage");
  }
});

