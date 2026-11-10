import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import type { Socket } from "node:net";
import test from "node:test";
import { connectionObserver, type ConnectionDiagnostic } from "../../scripts/collector-connection";

test("connection progress distinguishes DNS, TCP and TLS timeout without foreign error/address data", () => {
  for (const phase of ["dns", "tcp", "tls"] as const) {
    let clock = 0;
    const records: ConnectionDiagnostic[] = [], socket = new EventEmitter() as Socket;
    const observer = connectionObserver("www.knu.ac.kr", r => records.push(r), () => clock);
    observer.attach(socket);
    if (phase !== "dns") { clock = 10; socket.emit("lookup", null, "192.0.2.99", 4, "synthetic-secret"); }
    if (phase === "tls") { clock = 100; socket.emit("connect"); }
    clock = 20_000;
    observer.finish({ code: "UND_ERR_CONNECT_TIMEOUT", message: "synthetic-secret", address: "192.0.2.99" });
    observer.finish(null);
    assert.equal(records.length, 1);
    assert.equal(records[0].phase, phase); assert.equal(records[0].code, "CONNECT_TIMEOUT");
    assert.equal(records[0].dns_ms, phase === "dns" ? null : 10);
    assert.equal(records[0].tcp_ms, phase === "tls" ? 90 : null);
    assert.equal(records[0].tls_ms, null);
    assert.ok(!JSON.stringify(records).includes("synthetic-secret"));
    assert.ok(!JSON.stringify(records).includes("192.0.2.99"));
    assert.equal(socket.eventNames().length, 0);
  }
});
test("successful connection progress precedes the connector callback and preserves bounded timings", () => {
  let clock = 0;
  const records: ConnectionDiagnostic[] = [], socket = new EventEmitter() as Socket;
  const observer = connectionObserver("home.knu.ac.kr", r => records.push(r), () => clock);
  socket.once("secureConnect", () => observer.finish(null));
  observer.attach(socket);
  clock = 5; socket.emit("lookup", null);
  clock = 15; socket.emit("connect");
  clock = 35; socket.emit("secureConnect");
  assert.deepEqual(records, [{ host: "home.knu.ac.kr", phase: "ready", code: "OK",
    elapsed_ms: 35, dns_ms: 5, tcp_ms: 10, tls_ms: 20 }]);
  assert.equal(socket.eventNames().length, 0);
});
test("connection diagnostics reject unknown hosts and failing sinks cannot change callbacks", () => {
  assert.throws(() => connectionObserver("localhost", () => {}), /SCOPE_INVALID/);
  const observer = connectionObserver("www.knu.ac.kr", () => { throw Error("synthetic-secret"); });
  observer.attach(new EventEmitter() as Socket);
  assert.doesNotThrow(() => observer.finish({ code: "CERT_HAS_EXPIRED" }));
});
