import postgres from "postgres";
import { AdminOperatorError, operatorCommand } from "../src/admin/operator";

// No dotenv, shared ingestion connection, provider admin SDK or dynamic SQL.
// Connection/IDs are operator-supplied environment values, never command args.
async function main() {
let sql: ReturnType<typeof postgres> | undefined;
try {
  const c = operatorCommand(process.env, process.argv.slice(2));
  sql = postgres(c.database, { max: 1, connect_timeout: 10, idle_timeout: 5,
    connection: { application_name: "aichive-admin-operator", statement_timeout: 15000, lock_timeout: 5000 },
    ssl: c.local ? false : "verify-full", onnotice: () => {} });
  let value: unknown;
  if (c.command === "purge") value = (await sql`select auth_private.purge_admin_operator_audit() value`)[0].value;
  else if (c.command === "audit") value = (await sql`select auth_private.read_admin_operator_audit(1) value`)[0].value;
  else if (c.command === "preview") value = (await sql`select auth_private.preview_admin_operator(${c.project},${c.primary!}::uuid,${c.backup!}::uuid) value`)[0].value;
  else value = (await sql`select auth_private.apply_admin_operator(${c.project},${c.primary!}::uuid,${c.backup!}::uuid,
    ${c.command},${c.account!}::uuid,${c.operation!}::uuid,${c.fingerprint!},${c.previewedAt!}::timestamptz) value`)[0].value;
  console.log(JSON.stringify({ check: `ADMIN_${c.command.toUpperCase()}_PASS`, value }));
} catch (error) {
  const message = error instanceof Error ? error.message : "";
  // Never echo a URL, arbitrary provider exception, query parameters or stack.
  const code = error instanceof AdminOperatorError ? error.code : /^ADMIN_[A-Z_]+$/.test(message) ? message : "ADMIN_OPERATOR_FAILED";
  console.error(code); process.exitCode = 1;
} finally { await sql?.end({ timeout: 5 }); }
}
main().catch(() => { console.error("ADMIN_OPERATOR_FAILED"); process.exitCode = 1; });
