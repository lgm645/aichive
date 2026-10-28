/** Operator confirmation is a precondition; only DB role grants confer authority. */
export class AdminOperatorError extends Error {
  constructor(public readonly code: string) { super(code); }
}
export const adminWorkCapabilities = ["verification_reviewer", "notice_source_manager", "qna_moderator", "account_sanction_manager"] as const;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function operatorId(value: string | undefined): string {
  if (!value || !uuid.test(value)) throw new AdminOperatorError("ADMIN_INVALID_ID");
  return value.toLowerCase();
}
export function operatorAccount(value: string | undefined): string | null {
  return value === "retired" ? null : operatorId(value);
}
export function operatorTarget(env: Record<string, string | undefined>) {
  const project = env.AICHIVE_ADMIN_PROJECT_REF;
  let url: URL;
  try { url = new URL(env.AICHIVE_ADMIN_DATABASE_URL ?? ""); }
  catch { throw new AdminOperatorError("ADMIN_INVALID_CONNECTION"); }
  if (!["postgres:", "postgresql:"].includes(url.protocol) || url.hash || url.search || !url.username) throw new AdminOperatorError("ADMIN_INVALID_CONNECTION");
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (local) {
    if (!project || !/^local-[a-z0-9-]{1,40}$/.test(project) || env.AICHIVE_ADMIN_LOCAL !== "1") throw new AdminOperatorError("ADMIN_LOCAL_OPT_IN_REQUIRED");
  } else {
    // Only the explicitly designated AICHIVE installation. Unknown projects
    // require a reviewed change; notice_all is never an operator target.
    if (project !== "hxxlyxcgkioadpqzdgnj" || url.pathname !== "/postgres") throw new AdminOperatorError("ADMIN_PROJECT_DENIED");
    const direct = url.hostname === `db.${project}.supabase.co`;
    const pooler = /^aws-[0-9]+-[a-z0-9-]+\.pooler\.supabase\.com$/.test(url.hostname)
      && decodeURIComponent(url.username).endsWith(`.${project}`);
    if ((!direct && !pooler) || !["", "5432", "6543"].includes(url.port)) throw new AdminOperatorError("ADMIN_PROJECT_DENIED");
  }
  return { database: url.href, project: project!, local };
}
interface OperatorCommand {
  database: string; project: string; local: boolean; command: string;
  primary?: string | null; backup?: string | null; operation?: string;
  fingerprint?: string; previewedAt?: string; account?: string | null;
}
export function operatorCommand(env: Record<string, string | undefined>, args: string[]): OperatorCommand {
  if (args.length > 1) throw new AdminOperatorError("ADMIN_INVALID_COMMAND");
  const command = args[0] ?? "preview";
  if (!["preview", "initialize", "revoke", "restore", "audit", "purge"].includes(command)) throw new AdminOperatorError("ADMIN_INVALID_COMMAND");
  const target = operatorTarget(env);
  if (["audit", "purge"].includes(command)) {
    if (command === "purge" && env.AICHIVE_ADMIN_CONFIRM !== "purge-expired-audit") throw new AdminOperatorError("ADMIN_CONFIRM_REQUIRED");
    return { ...target, command };
  }
  const primary = operatorAccount(env.AICHIVE_ADMIN_PRIMARY_ACCOUNT_ID), backup = operatorAccount(env.AICHIVE_ADMIN_BACKUP_ACCOUNT_ID);
  if ((!primary && !backup) || primary === backup) throw new AdminOperatorError("ADMIN_DISTINCT_ACCOUNTS_REQUIRED");
  if (command === "preview") return { ...target, command, primary, backup };
  const operation = operatorId(env.AICHIVE_ADMIN_OPERATION_ID);
  if (env.AICHIVE_ADMIN_CONFIRM !== `${command}:${operation}`) throw new AdminOperatorError("ADMIN_CONFIRM_REQUIRED");
  if (command === "initialize" && (!primary || !backup)) throw new AdminOperatorError("ADMIN_DISTINCT_ACCOUNTS_REQUIRED");
  const fingerprint = env.AICHIVE_ADMIN_FINGERPRINT, previewedAt = env.AICHIVE_ADMIN_PREVIEWED_AT;
  if (!fingerprint || !/^[a-f0-9]{32}$/.test(fingerprint) || !previewedAt || !Number.isFinite(Date.parse(previewedAt))) throw new AdminOperatorError("ADMIN_PREVIEW_REQUIRED");
  const account = command === "initialize" ? null : operatorId(env.AICHIVE_ADMIN_TARGET_ACCOUNT_ID);
  if (account !== null && account !== primary && account !== backup) throw new AdminOperatorError("ADMIN_TARGET_NOT_IN_ROSTER");
  return { ...target, command, primary, backup, operation, fingerprint, previewedAt, account };
}
