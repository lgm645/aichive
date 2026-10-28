import type { AccountClient } from "../auth/account";
export interface OperatorAuditEvent { event_id: string; occurred_at: string; action: "initialize" | "revoke" | "restore"; changed_count: number; }
export async function operatorAudit(client: Pick<AccountClient, "rpc">, value?: string): Promise<{ page: number; events: OperatorAuditEvent[] }> {
  const page = value === undefined ? 1 : Number(value);
  if (!Number.isInteger(page) || page < 1 || page > 10000) throw new Error("ADMIN_INVALID_PAGE");
  const { data, error } = await client.rpc("my_admin_operator_audit", { p_page: page });
  if (error || !Array.isArray(data)) throw new Error("ADMIN_AUDIT_DENIED");
  const events = data.map((r: Record<string, unknown>) => {
    if (!r || typeof r.event_id !== "string" || typeof r.occurred_at !== "string" || !["initialize", "revoke", "restore"].includes(String(r.action))
      || !Number.isInteger(r.changed_count) || Number(r.changed_count) < 0 || Number(r.changed_count) > 4) throw new Error("ADMIN_AUDIT_UNAVAILABLE");
    return { event_id: r.event_id, occurred_at: r.occurred_at, action: r.action as OperatorAuditEvent["action"], changed_count: Number(r.changed_count) };
  });
  return { page, events };
}
