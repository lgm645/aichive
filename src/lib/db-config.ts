import { isIP } from "node:net";
import { CollectionError } from "./collection-errors";

type DatabaseConfig = { kind: "pglite"; dataDir: string } |
  { kind: "postgres"; url: string; local: boolean };

// Pure validation happens before importing/constructing any database client.
export function databaseConfig(env: Readonly<Record<string, string | undefined>>): DatabaseConfig {
  const explicit = (env.DB_DRIVER ?? "").trim().toLowerCase();
  if (explicit && explicit !== "postgres" && explicit !== "pglite") {
    throw new CollectionError("DB_DRIVER_UNSUPPORTED");
  }
  if (explicit === "pglite") return { kind: "pglite", dataDir: env.PGLITE_DATA ?? "./.pgdata" };
  const url = (env.DATABASE_URL ?? "").trim();
  if (!url) {
    if (explicit === "postgres") throw new CollectionError("DB_URL_REQUIRED");
    return { kind: "pglite", dataDir: env.PGLITE_DATA ?? "./.pgdata" };
  }
  let parsed: URL;
  try { parsed = new URL(url); }
  catch { throw new CollectionError("DB_URL_INVALID"); }
  if (parsed.protocol !== "postgres:" && parsed.protocol !== "postgresql:") {
    throw new CollectionError("DB_PROTOCOL_UNSUPPORTED");
  }
  const host = parsed.hostname;
  const ipv6 = host.startsWith("[") && host.endsWith("]") && isIP(host.slice(1, -1)) === 6;
  try {
    if (!/^postgres(?:ql)?:\/\//i.test(url) || /[\s\\]/.test(url) || parsed.hash ||
        !host || (!ipv6 && !/^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/i.test(host)) ||
        (parsed.port && (Number(parsed.port) < 1 || Number(parsed.port) > 65535))) throw new Error();
    // URL accepts malformed percent escapes; postgres.js decodes these later.
    decodeURIComponent(url);
  } catch { throw new CollectionError("DB_URL_INVALID"); }
  return { kind: "postgres", url, local: ["localhost", "127.0.0.1", "[::1]"].includes(host.toLowerCase()) };
}
