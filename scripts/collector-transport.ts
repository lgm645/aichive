import { Agent, buildConnector, type Dispatcher } from "undici";
import type { Socket } from "node:net";
import { connectionObserver, type ConnectionDiagnostic } from "./collector-connection";

export const collectorTransportOptions = {
  connect: { timeout: 20_000 },
  headersTimeout: 30_000,
  bodyTimeout: 30_000,
  connections: 1,
  pipelining: 1,
} as const;

export interface CollectorTransport { send: typeof fetch; close(): Promise<void> }

export function createCollectorTransport(onConnection = (record: ConnectionDiagnostic) =>
  console.log("[collector-connect] " + JSON.stringify(record))): CollectorTransport {
  const connect = buildConnector(collectorTransportOptions.connect);
  const agent = new Agent({ ...collectorTransportOptions, connect: (options, callback) => {
    let observer: ReturnType<typeof connectionObserver>;
    try {
      observer = connectionObserver(options.hostname, onConnection);
    } catch {
      // Target authority stays in request-fetch. Preserve the transport's
      // loopback fixture support, but never emit an unregistered hostname.
      observer = { attach() {}, finish() {} };
    }
    try {
      // Undici 7.30.1 returns the socket (verified in its pinned implementation),
      // although its public connector type declares void. No API upgrade.
      const socket = connect(options, (...args) => {
        observer.finish(args[0]); callback(...args);
      }) as unknown as Socket;
      observer.attach(socket);
    } catch (error) {
      observer.finish(error);
      callback(error instanceof Error ? error : new Error("COLLECTOR_CONNECTION_FAILED"), null);
    }
  } });
  return {
    send: (input, init) => fetch(input, {
      ...init, dispatcher: agent,
    } as RequestInit & { dispatcher: Dispatcher }),
    close: async () => { await agent.destroy(); },
  };
}

export async function withCollectorTransport<T>(
  run: (send: typeof fetch) => Promise<T>,
  create: () => CollectorTransport = createCollectorTransport,
): Promise<T> {
  const transport = create();
  try { return await run(transport.send); }
  finally { await transport.close(); }
}
