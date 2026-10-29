import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { GET, POST } from "../../src/app/api/refresh/route";

test("GET is read-only and manual POST defaults unavailable without exposing configuration", async () => {
  for(let repeat=0;repeat<3;repeat++){
    const read=await GET(),write=await POST();
    assert.equal(read.status,200);assert.deepEqual(await read.json(),{ok:true,canRefresh:false});
    assert.equal(write.status,503);assert.deepEqual(await write.json(),{ok:false,code:"manual_unavailable"});
    for(const response of [read,write])assert.match(response.headers.get("cache-control")??"",/private.*no-store/);
  }
});

test("GET cannot trigger collection and explicit route preserves origin/account guards", () => {
  const route = readFileSync("src/app/api/refresh/route.ts", "utf8");
  const get=route.slice(route.indexOf("export async function GET"),route.indexOf("export async function POST"));
  assert.doesNotMatch(get,/manualCollection|runScrape|claimRefresh/);
  assert.match(route,/sameOriginMutation/);assert.match(route,/await requireAccount\(client\)/);
});

test("legacy RefreshButton cannot enable manual collection after denied status", () => {
  const button = readFileSync("src/app/components/RefreshButton.tsx", "utf8");
  assert.match(button, /available:\s*r\.ok/);
  assert.match(button, /st\?\.available\s*===\s*true/);
  assert.match(button, /disabled=\{busy\s*\|\|\s*!canRefresh\}/);
});
