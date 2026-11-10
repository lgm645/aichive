import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import test from "node:test";
import { boundedMilliseconds, networkDiagnosticHosts, probeHost, type NetworkDiagnostic, type ProbeIO } from "../../scripts/notice-network-diagnostics";

const host = "www.knu.ac.kr";
function fixture(events: (socket: EventEmitter) => void = () => {}) {
  let destroyed = 0, connects = 0;
  const options: unknown[] = [];
  const socket = Object.assign(new EventEmitter(), { destroy: () => { destroyed++; } });
  const io: Partial<ProbeIO> = {
    lookup: (async () => ({ address: "192.0.2.1", family: 4 })) as ProbeIO["lookup"],
    connect: ((value: unknown) => {
      connects++; options.push(value); queueMicrotask(() => events(socket)); return socket;
    }) as unknown as ProbeIO["connect"],
    timeoutMs: 10,
  };
  return { io, socket, options, destroyed: () => destroyed, connects: () => connects };
}
test("network probes allow only four registered hosts and never accept an arbitrary target", async () => {
  assert.equal(networkDiagnosticHosts.length, 4);
  const f = fixture();
  for (const target of ["localhost", "127.0.0.1", "https://www.knu.ac.kr", "www.knu.ac.kr.evil.invalid"]) {
    await assert.rejects(probeHost(target, () => {}, f.io), /SCOPE_INVALID/);
  }
  assert.equal(f.connects(), 0);
});
test("network probes report DNS/TCP/TLS without HTTP and retain verified SNI", async () => {
  const f = fixture(s => { s.emit("connect"); s.emit("secureConnect"); });
  const records: NetworkDiagnostic[] = [];
  assert.equal(await probeHost(host, r => records.push(r), f.io), true);
  assert.deepEqual(records.map(r => [r.phase, r.code]), [["dns", "OK"], ["tcp", "OK"], ["tls", "OK"]]);
  assert.equal(f.destroyed(), 1);
  assert.equal(f.connects(), 1);
  assert.deepEqual(f.options, [{ host: "192.0.2.1", port: 443, servername: host,
    rejectUnauthorized: true, ALPNProtocols: ["http/1.1"] }]);
  assert.ok(!JSON.stringify(records).includes("192.0.2.1"));
});
test("network probes distinguish a stalled TCP connection from a stalled TLS handshake and close sockets", async () => {
  for (const connected of [false, true]) {
    const f = fixture(s => { if (connected) s.emit("connect"); });
    const records: NetworkDiagnostic[] = [];
    assert.equal(await probeHost(host, r => records.push(r), f.io), false);
    assert.equal(records.at(-1)?.phase, connected ? "tls" : "tcp");
    assert.equal(records.at(-1)?.code, "CONNECT_TIMEOUT");
    assert.equal(f.destroyed(), 1);
  }
});
test("network probes contain DNS errors, do not connect after a DNS timeout and never log foreign strings", async () => {
  for (const lookup of [
    async () => { throw { code: "ENOTFOUND", message: "synthetic-secret-url" }; },
    async () => await new Promise<never>(() => {}),
  ]) {
    const f = fixture(), records: NetworkDiagnostic[] = [];
    assert.equal(await probeHost(host, r => records.push(r), { ...f.io, lookup: lookup as ProbeIO["lookup"] }), false);
    assert.equal(f.connects(), 0);
    assert.equal(records[0].phase, "dns"); assert.equal(records[0].code, "DNS_FAILURE");
    assert.ok(!JSON.stringify(records).includes("synthetic-secret"));
  }
});
test("network probes retain TLS validation failures and ignore failing diagnostic sinks", async () => {
  const f = fixture(s => { s.emit("connect"); s.emit("error", { code: "CERT_HAS_EXPIRED", message: "synthetic-secret" }); });
  const records: NetworkDiagnostic[] = [];
  assert.equal(await probeHost(host, r => records.push(r), f.io), false);
  assert.equal(records.at(-1)?.code, "TLS_FAILURE");
  assert.ok(!JSON.stringify(records).includes("synthetic-secret"));
  const ok = fixture(s => { s.emit("connect"); s.emit("secureConnect"); });
  assert.equal(await probeHost(host, () => { throw Error("sink"); }, ok.io), true);
  assert.equal(ok.destroyed(), 1);
  assert.deepEqual([-1, NaN, Infinity, 1.7, 1e9].map(boundedMilliseconds), [0, 0, 0, 2, 900000]);
});
