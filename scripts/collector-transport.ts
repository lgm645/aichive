import { Agent, type Dispatcher } from "undici";

export const collectorTransportOptions = {
  connect: { timeout: 20_000 },
  headersTimeout: 30_000,
  bodyTimeout: 30_000,
  connections: 1,
  pipelining: 1,
} as const;

export interface CollectorTransport { send: typeof fetch; close(): Promise<void> }

export function createCollectorTransport(): CollectorTransport {
  const agent = new Agent(collectorTransportOptions);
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
