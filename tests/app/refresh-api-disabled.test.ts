import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { GET, POST } from "../../src/app/api/refresh/route";

test("legacy refresh GET and POST both refuse requests without exposing details", async () => {
  const handlers = [GET, POST];
  for (const handler of handlers) {
    for (let repeat = 0; repeat < 3; repeat += 1) {
      const response = await handler();
      assert.equal(response.status, 403);
      assert.equal(response.headers.get("cache-control"), "no-store");
      assert.deepEqual(await response.json(), { ok: false, code: "REFRESH_DISABLED" });
    }
  }
});

test("refresh route cannot import collectors, databases or cache mutation", () => {
  const route = readFileSync("src/app/api/refresh/route.ts", "utf8");
  assert.doesNotMatch(route, /\b(?:import|require)\s*(?:\(|\{|\*|["'])/);
  assert.doesNotMatch(route, /\b(?:runScrape|claimRefresh|getLastRefreshMs|revalidateTag)\b/);
  assert.doesNotMatch(route, /\bprocess\.env\b/);
});

test("legacy RefreshButton cannot enable manual collection after denied status", () => {
  const button = readFileSync("src/app/components/RefreshButton.tsx", "utf8");
  assert.match(button, /available:\s*r\.ok/);
  assert.match(button, /st\?\.available\s*===\s*true/);
  assert.match(button, /disabled=\{busy\s*\|\|\s*!canRefresh\}/);
});
