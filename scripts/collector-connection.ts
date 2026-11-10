import type { Socket } from "node:net";
import { SOURCES } from "../src/sources/config";
import { classifyHttpFailure, type HttpFailureCode } from "../src/lib/http-failure";

const hosts = new Set(SOURCES.filter(source => source.enabled).map(source => new URL(source.listUrl).hostname));
export interface ConnectionDiagnostic {
  host: string;
  phase: "dns" | "tcp" | "tls" | "ready";
  code: HttpFailureCode | "OK";
  elapsed_ms: number;
  dns_ms: number | null;
  tcp_ms: number | null;
  tls_ms: number | null;
}
const milliseconds = (value: number) => Number.isFinite(value)
  ? Math.min(900_000, Math.max(0, Math.round(value))) : 0;

// This observes a scheduled connector; it neither creates requests nor changes
// resolver/TLS/timeout behavior. Socket addresses and foreign errors never leave.
export function connectionObserver(host: string, emit: (record: ConnectionDiagnostic) => void,
  now = Date.now) {
  if (!hosts.has(host)) throw new Error("COLLECTOR_CONNECTION_SCOPE_INVALID");
  const started = now();
  let dnsAt: number | undefined, tcpAt: number | undefined, tlsAt: number | undefined;
  let socket: Socket | undefined, finished = false;
  const lookedUp = (error: Error | null) => { if (!error && dnsAt === undefined) dnsAt = now(); };
  const connected = () => { tcpAt = now(); };
  const secured = () => { tlsAt = now(); };
  return {
    attach(value: Socket) {
      if (finished) return;
      socket = value;
      socket.once("lookup", lookedUp);
      socket.once("connect", connected);
      // Undici calls its callback during secureConnect, before later listeners.
      // Prepend our observer so a successful handshake has its final timestamp.
      socket.prependOnceListener("secureConnect", secured);
    },
    finish(error: unknown) {
      if (finished) return;
      finished = true;
      socket?.removeListener("lookup", lookedUp);
      socket?.removeListener("connect", connected);
      socket?.removeListener("secureConnect", secured);
      const duration = (end: number | undefined, start: number) => end === undefined ? null : milliseconds(end - start);
      const code = error ? classifyHttpFailure(error).code : "OK";
      const phase = !error ? "ready" : tcpAt !== undefined ? "tls" : dnsAt !== undefined ? "tcp" : "dns";
      try { emit({ host, phase, code, elapsed_ms: milliseconds(now() - started),
        dns_ms: duration(dnsAt, started), tcp_ms: duration(tcpAt, dnsAt ?? started),
        tls_ms: duration(tlsAt, tcpAt ?? started) }); }
      catch { /* Diagnostics must never affect the connector callback. */ }
    },
  };
}
