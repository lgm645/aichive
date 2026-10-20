import assert from "node:assert/strict";
import { Socket } from "node:net";
import test from "node:test";
import { databaseConfig } from "../../src/lib/db-config";
import { checkCollectionReadiness, endDb } from "../../src/lib/db";
import { executeDbCheck, executeScrape } from "../../src/scraper/cli";
import { CollectionError, safeErrorCode } from "../../src/lib/collection-errors";
import { fetchHtml } from "../../src/lib/http";

test("T1 explicit PostgreSQL rejects empty/malformed/unsupported URLs before any socket, with safe nonempty codes", async () => {
  const connect = Socket.prototype.connect;
  let sockets = 0;
  Socket.prototype.connect = function () { sockets++; throw new Error("unexpected connection"); } as typeof connect;
  try {
    process.env.DB_DRIVER = "postgres";
    const cases = [
      ["", "DB_URL_REQUIRED"], ["  ", "DB_URL_REQUIRED"],
      ["not-a-url", "DB_URL_INVALID"], ["postgres://", "DB_URL_INVALID"],
      ["postgres:///db", "DB_URL_INVALID"], ["postgres://host:99999/db", "DB_URL_INVALID"],
      ["postgres://host:0/db", "DB_URL_INVALID"], ["postgres://u:%ZZ@host/db", "DB_URL_INVALID"],
      ["postgres://host/db#fragment", "DB_URL_INVALID"], ["postgres://host\n/db", "DB_URL_INVALID"],
      ["https://synthetic:secret@example.invalid/db", "DB_PROTOCOL_UNSUPPORTED"],
      ["file:///tmp/db", "DB_PROTOCOL_UNSUPPORTED"],
    ];
    for (const [url, code] of cases) {
      process.env.DATABASE_URL = url;
      await assert.rejects(checkCollectionReadiness(), error => error instanceof CollectionError && error.message === code);
      await endDb(); // Rejected lazy init is reset safely for the next case.
    }
    assert.equal(sockets, 0);
    assert.deepEqual(databaseConfig({ DB_DRIVER: "pglite", DATABASE_URL: "ignored-synthetic", PGLITE_DATA: "memory://" }), { kind: "pglite", dataDir: "memory://" });
    assert.equal(databaseConfig({}).kind, "pglite");
    assert.throws(() => databaseConfig({ DB_DRIVER: "typo" }), /DB_DRIVER_UNSUPPORTED/);
    assert.throws(() => databaseConfig({ DATABASE_URL: "malformed" }), /DB_URL_INVALID/);
    const remote = databaseConfig({ DATABASE_URL: "postgres://localhost:synthetic@db.example.invalid/test" });
    assert.equal(remote.kind === "postgres" && remote.local, false, "credentials cannot opt a remote host out of TLS");
    for (const host of ["localhost", "127.0.0.1", "[::1]"]) {
      const c = databaseConfig({ DB_DRIVER: "postgres", DATABASE_URL: `postgresql://synthetic@${host}:5432/test` });
      assert.equal(c.kind === "postgres" && c.local, true);
    }
  } finally { Socket.prototype.connect = connect; await endDb(); process.env.DB_DRIVER = "pglite"; process.env.DATABASE_URL = ""; }
});

test("T2 CLI, summary, annotation, cleanup and HTTP retry logs never serialize raw exceptions", async () => {
  const secret = "synthetic-password-DO-NOT-LOG postgres://fake:synthetic-secret@db.invalid/name?token=synthetic-token";
  const original = { log: console.log, warn: console.warn, error: console.error, fetch: globalThis.fetch };
  const output: string[] = [], summaries: string[] = [];
  console.log = console.warn = console.error = (...args: unknown[]) => { output.push(args.join(" ")); };
  process.env.GITHUB_ACTIONS = "true";
  const deps = { close: async () => {}, summary: async (body: string) => { summaries.push(body); } };
  try {
    assert.equal(await executeDbCheck({ ...deps, check: async () => { throw new Error(secret); } }), 1);
    assert.equal(await executeScrape(["--all"], { ...deps, run: async () => { throw new Error(secret); } }), 1);
    assert.equal(await executeDbCheck({ check: async () => {}, close: async () => { throw new Error(secret); }, summary: async () => { throw new Error(secret); } }), 1);
    globalThis.fetch = async () => { throw new Error(secret); };
    await assert.rejects(fetchHtml("https://example.invalid/?synthetic-token", { retryBaseMs: 0, retries: 1 }));
    assert.equal(safeErrorCode(new Error(""), "COLLECTION_FAILED"), "COLLECTION_FAILED");
    assert.equal(safeErrorCode({ code: "DB_URL_REQUIRED", message: secret }, "COLLECTION_FAILED"), "COLLECTION_FAILED");
    const combined = [...output, ...summaries].join("\n");
    for (const marker of ["synthetic-password", "postgres://", "synthetic-secret", "synthetic-token", "db.invalid"]) assert.equal(combined.includes(marker), false);
    for (const code of ["DB_CONNECTION_FAILED", "COLLECTION_FAILED", "DB_CLOSE_FAILED", "SUMMARY_WRITE_FAILED", "HTTP_REQUEST_FAILED", "::error title=Notice collection::"]) assert.ok(combined.includes(code));
  } finally {
    console.log = original.log; console.warn = original.warn; console.error = original.error; globalThis.fetch = original.fetch;
    delete process.env.GITHUB_ACTIONS;
  }
});
