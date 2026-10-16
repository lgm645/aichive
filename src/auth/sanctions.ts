import type { AccountClient } from "./account";

export class SanctionError extends Error {
  constructor(public readonly code: "invalid_input" | "forbidden" | "conflict" | "unavailable" | "limited") { super(code); }
}
export const sanctionLabels = { legacy_observation: "기존 제한 확인", warn: "경고", retract: "경고 철회", restrict: "커뮤니티 활동 제한", release: "제한 해제" } as const;
export const appealLabels = { pending: "접수", reviewing: "검토 중", closed: "검토 완료" } as const;
export type SanctionOperation = keyof typeof sanctionLabels;
export type AppealStatus = keyof typeof appealLabels;
export interface AppealReceipt { appeal_id: string; submitted_at: string; status: AppealStatus; safe_reason: string | null; }
export interface SanctionAction {
  action_id: string; operation: SanctionOperation; safe_reason: string | null; occurred_at: string | null; recorded_at: string;
  reverses_action_id: string | null; reversed: boolean; appeal: AppealReceipt | null;
}
export type SanctionClient = Pick<AccountClient, "rpc">;
export function sanctionId(v: unknown): string {
  if (typeof v !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)) throw new SanctionError("invalid_input"); return v.toLowerCase();
}
export function sanctionPage(v?: unknown): number {
  if (v === undefined) return 1;
  if (!/^[1-9][0-9]{0,4}$/.test(String(v)) || Number(v) > 10000) throw new SanctionError("invalid_input"); return Number(v);
}
export function sanctionText(v: unknown, max: number): string {
  if (typeof v !== "string") throw new SanctionError("invalid_input"); const s = v.replace(/\r\n/g, "\n").trim().normalize("NFC");
  if (!s || Array.from(s).length > max || /[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(s)) throw new SanctionError("invalid_input"); return s;
}
export async function sanctionRPC(client: SanctionClient, name: string, args?: Record<string, unknown>): Promise<unknown> {
  const { data, error } = await client.rpc(name, args);
  if (error) throw new SanctionError(error.code === "42501" ? "forbidden" : ["40001", "40P01", "23505"].includes(error.code) ? "conflict" : error.code === "22023" ? "invalid_input" : error.code === "P0001" ? "limited" : "unavailable");
  return data;
}
// Construct allowlisted DTOs so unexpected private fields never cross into pages.
export const sanctionValue = {
  row(v: unknown): Record<string, unknown> { if (!v || typeof v !== "object" || Array.isArray(v)) throw new SanctionError("unavailable"); return v as Record<string, unknown>; },
  text(v: unknown, max = 2000): string { if (typeof v !== "string" || Array.from(v).length > max) throw new SanctionError("unavailable"); return v; },
  nullable(v: unknown, max = 2000): string | null { return v === null ? null : sanctionValue.text(v, max); },
  id(v: unknown): string | null { return v === null ? null : sanctionId(v); },
  boolean(v: unknown): boolean { if (typeof v !== "boolean") throw new SanctionError("unavailable"); return v; },
  date(v: unknown): string { const s = sanctionValue.text(v, 100); if (!Number.isFinite(Date.parse(s))) throw new SanctionError("unavailable"); return s; },
  array<T>(v: unknown, parse: (v: unknown) => T): T[] { if (!Array.isArray(v) || v.length > 20) throw new SanctionError("unavailable"); return v.map(parse); },
  choice<T extends string>(v: unknown, choices: readonly T[]): T { if (typeof v !== "string" || !choices.includes(v as T)) throw new SanctionError("unavailable"); return v as T; },
};
export function appealReceipt(v: unknown): AppealReceipt {
  const r = sanctionValue.row(v); return { appeal_id: sanctionId(r.appeal_id), submitted_at: sanctionValue.date(r.submitted_at), status: sanctionValue.choice(r.status, ["pending", "reviewing", "closed"]), safe_reason: sanctionValue.nullable(r.safe_reason, 500) };
}
export function sanctionAction(v: unknown): SanctionAction {
  const r = sanctionValue.row(v); return { action_id: sanctionId(r.action_id), operation: sanctionValue.choice(r.operation, Object.keys(sanctionLabels) as SanctionOperation[]),
    safe_reason: sanctionValue.nullable(r.safe_reason, 500), occurred_at: r.occurred_at === null ? null : sanctionValue.date(r.occurred_at), recorded_at: sanctionValue.date(r.recorded_at),
    reverses_action_id: sanctionValue.id(r.reverses_action_id), reversed: sanctionValue.boolean(r.reversed), appeal: r.appeal === null ? null : appealReceipt(r.appeal) };
}
export async function mySanctions(client: SanctionClient, page?: unknown) {
  const r = sanctionValue.row(await sanctionRPC(client, "my_account_sanctions", { p_page: sanctionPage(page) }));
  return { restricted: sanctionValue.boolean(r.restricted), current_action: r.current_action === null ? null : sanctionAction(r.current_action), actions: sanctionValue.array(r.actions, sanctionAction), page: sanctionPage(r.page), has_more: sanctionValue.boolean(r.has_more) };
}
export async function appealSanction(client: SanctionClient, action: unknown, explanation: unknown) {
  return appealReceipt(await sanctionRPC(client, "appeal_my_account_sanction", { p_action_id: sanctionId(action), p_explanation: sanctionText(explanation, 2000) }));
}
