import { lookup } from "node:dns/promises";
import { connect } from "node:tls";
import { resolve } from "node:path";
import { SOURCES } from "../src/sources/config";
import { classifyHttpFailure, type HttpFailureCode } from "../src/lib/http-failure";

// Fixed existing hosts: two repeatedly failing, library's intermittent host,
// and one successful campus control. No CLI/env/request can supply a target.
const targetIds = ["knu-main", "seeai", "library", "see"] as const;
export const networkDiagnosticHosts = Object.freeze(targetIds.map(id =>
  new URL(SOURCES.find(source => source.id === id && source.enabled)!.listUrl).hostname));
export interface NetworkDiagnostic {
  host: string;
  phase: "dns" | "tcp" | "tls";
  code: HttpFailureCode | "OK";
  elapsed_ms: number;
}
export const boundedMilliseconds = (value: number): number =>
  Number.isFinite(value) ? Math.min(900_000, Math.max(0, Math.round(value))) : 0;

export interface ProbeIO {
  lookup: (host: string) => Promise<{ address: string; family: number }>;
  connect: typeof connect;
  now: () => number;
  timeoutMs: number;
}
export async function probeHost(host: string, emit: (record: NetworkDiagnostic) => void,
  overrides: Partial<ProbeIO> = {}): Promise<boolean> {
  if (!networkDiagnosticHosts.includes(host)) throw new Error("COLLECTOR_DIAGNOSTIC_SCOPE_INVALID");
  const io: ProbeIO = { lookup, connect, now: Date.now, timeoutMs: 20_000, ...overrides };
  const record = (phase: NetworkDiagnostic["phase"], code: NetworkDiagnostic["code"], start: number) => {
    try { emit({ host, phase, code, elapsed_ms: boundedMilliseconds(io.now() - start) }); }
    catch { /* Observability cannot alter a connection result. */ }
  };
  const started = io.now();
  let address: Awaited<ReturnType<ProbeIO["lookup"]>>;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    address = await Promise.race([
      io.lookup(host),
      new Promise<never>((_, reject) => { timer = setTimeout(() => reject({code: "EAI_AGAIN"}), io.timeoutMs); }),
    ]);
    record("dns", "OK", started);
  } catch (error) { record("dns", classifyHttpFailure(error).code, started); return false; }
  finally { clearTimeout(timer); }

  return new Promise<boolean>(done => {
    let phase: "tcp" | "tls" = "tcp", phaseStarted = io.now(), settled = false;
    let socket: ReturnType<typeof connect> | undefined;
    const finish = (code: NetworkDiagnostic["code"]) => {
      if (settled) return;
      settled = true; clearTimeout(timer); socket?.destroy();
      record(phase, code, phaseStarted); done(code === "OK");
    };
    timer = setTimeout(() => finish("CONNECT_TIMEOUT"), io.timeoutMs);
    try {
      socket = io.connect({ host: address.address,
        port: 443, servername: host, rejectUnauthorized: true, ALPNProtocols: ["http/1.1"] });
      socket.once("connect", () => {
        record("tcp", "OK", phaseStarted); phase = "tls"; phaseStarted = io.now();
      });
      socket.once("secureConnect", () => finish("OK"));
      socket.once("error", error => finish(classifyHttpFailure(error).code));
      socket.once("close", () => { if (!settled) finish("CONNECTION_RESET"); });
    } catch (error) { finish(classifyHttpFailure(error).code); }
  });
}

export async function networkDiagnostics(emit = (record: NetworkDiagnostic) =>
  console.log("[collector-network-probe] " + JSON.stringify(record))): Promise<number> {
  const results = await Promise.all(networkDiagnosticHosts.map(host => probeHost(host, emit)));
  console.log(`COLLECTOR_NETWORK_PROBE_COMPLETE hosts=${results.length} ready=${results.filter(Boolean).length}`);
  return results.every(Boolean) ? 0 : 2;
}
if (process.argv[1] && resolve(process.argv[1]) === resolve("scripts/notice-network-diagnostics.ts")) {
  if (process.argv.length !== 2) throw new Error("COLLECTOR_DIAGNOSTIC_ARGUMENT_INVALID");
  void networkDiagnostics().then(code => { process.exitCode = code; });
}
