import assert from "node:assert/strict";
import test from "node:test";
import { createCatalogRefresh, type CatalogCache, type CatalogStore } from "../../src/timetable/catalog-refresh";
import { fetchSchoolRows, SchoolCatalogError } from "../../src/platform/timetable/school";
import type { Course, Semester } from "../../src/timetable/public";

const semester: Semester = { year: 2026, term: "2" };
const course: Course = {
  code: "TEST0001-001", name: "합성 과목", location: "101", instructor: "", department: "", category: "",
  credits: 3, rawTime: "", meetings: [],
};
const stale: CatalogCache = { courses: [course], checked_at: "2026-11-05T00:00:00Z", status: "stale" };

test("parallel stale lookups share school work and fresh or cooling lookups do not call the school", async () => {
  let cache = stale;
  let claims = 0, reads = 0, requests = 0;
  let failSecond = false;
  const store: CatalogStore = {
    read: async () => { reads++; return cache; },
    claim: async () => { claims++; return { claimed: true, token: "lease", queries: [{ college: "A" }, { college: "B" }] }; },
    admit: async () => ({ admitted: true, wait_ms: 0 }),
    publish: async (_, courses) => { cache = { courses, checked_at: "2026-11-06T00:00:00Z", status: "fresh" }; },
    fail: async (_, reason) => {
      assert.equal(reason, "upstream");
      cache = { ...cache, retry_at: new Date(Date.now() + 30_000).toISOString() };
    },
  };
  const lookup = createCatalogRefresh(store, async (_, query) => {
    requests++;
    if (failSecond && query.college === "B") throw new SchoolCatalogError("upstream");
    return [{ ...course, location: "202" }];
  });
  const [first, second] = await Promise.all([lookup(semester, "scope:02", true), lookup(semester, "scope:02", true)]);
  assert.equal(first.status, "fresh");
  assert.deepEqual(first, second);
  assert.equal(first.courses?.length, 1, "a cross-listed section is returned once");
  assert.equal(first.courses?.[0].location, "202");
  assert.deepEqual([claims, requests], [1, 2]);
  const previousReads = reads;
  assert.equal((await lookup(semester, "scope:02", true)).status, "fresh");
  assert.equal(reads, previousReads + 1, "the next query checks shared freshness");
  assert.deepEqual([claims, requests], [1, 2]);
  failSecond = true;
  cache = { ...first, status: "stale" };
  const failed = await lookup(semester, "scope:02", true);
  assert.equal(failed.checked_at, first.checked_at);
  assert.equal(failed.status, "stale");
  assert.deepEqual(failed.courses, first.courses);
  await lookup(semester, "scope:02", true);
  assert.deepEqual([claims, requests], [2, 4], "partial group failure starts a cooldown and publishes nothing");
});

test("school adapter requests only the approved endpoint and rejects invalid and oversized responses", async () => {
  const query = { estblYear: "2026", estblSmstrSctcd: "CMBS001400002", isApi: "Y" };
  const signal = new AbortController().signal;
  const received = await fetchSchoolRows(query, signal, async (url, request) => {
    assert.equal(String(url), "https://knuin.knu.ac.kr/public/web/stddm/lsspr/syllabus/lectPlnInqr/selectListLectPlnInqr");
    assert.equal(request?.redirect, "error");
    assert.equal(request?.cache, "no-store");
    assert.deepEqual(JSON.parse(String(request?.body)), { search: query });
    return Response.json({ success: true, data: [] });
  });
  assert.deepEqual(received.data, []);
  await assert.rejects(fetchSchoolRows(query, signal, async () => new Response("not json")), { code: "invalid" });
  await assert.rejects(fetchSchoolRows(query, signal, async () => new Response(new Uint8Array(20_000_001))), { code: "invalid" });
  await assert.rejects(fetchSchoolRows(query, signal, async () => new Response(null, { status: 503 })), { code: "upstream" });
});

test("an inconsistent full-school response cannot silently remove existing sections", async () => {
  const omitted = { ...course, code: "TEST0002-001", departmentCode: "D100" };
  let cache: CatalogCache = { ...stale, courses: [course, omitted] };
  let requests = 0, publications = 0;
  const lookup = createCatalogRefresh({
    read: async () => cache,
    claim: async () => ({ claimed: true, token: "lease", queries: [{}] }),
    admit: async () => ({ admitted: true, wait_ms: 0 }),
    publish: async (_, courses) => {
      publications++;
      cache = { ...cache, courses, status: "fresh" };
    },
    fail: async (_, reason) => { assert.equal(reason, "invalid"); },
  }, async (_, query) => {
    requests++;
    if (requests === 2 || (query.estblDprtnCd && requests === 5)) return [course, omitted];
    return [course];
  });
  const confirmation = { bootstrapCourses: [], departmentQuery: (code: string) => ({ estblDprtnCd: code }) };
  assert.deepEqual((await lookup(semester, "", true, confirmation)).courses, [course, omitted]);
  assert.equal(publications, 0);
  assert.deepEqual((await lookup(semester, "", true, confirmation)).courses, [course, omitted], "a department that still lists the section vetoes two matching full lists");
  assert.equal(publications, 0);
  assert.deepEqual((await lookup(semester, "", true, confirmation)).courses?.map(item => item.code), [course.code]);
  assert.equal(requests, 8);
  assert.equal(publications, 1, "matching full and department responses can withdraw a real cancellation");
});
