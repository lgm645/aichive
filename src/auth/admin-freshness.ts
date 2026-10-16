/** Opaque DB preconditions, never authority. POST handlers only forward saved values. */
export interface AdminContext { grant_version: string; restriction_version: string; }
export interface ResourceAdminContext extends AdminContext { resource_version: string; }
export interface AdminFormInput { expected_grant_version?: unknown; expected_restriction_version?: unknown; expected_resource_version?: unknown; }
export const adminFields = ["expected_grant_version", "expected_restriction_version"] as const;
export const resourceAdminFields = [...adminFields, "expected_resource_version"] as const;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function token(value: unknown, error: () => Error): string {
  if (typeof value !== "string" || !uuid.test(value)) throw error(); return value;
}
export function adminContext(value: unknown, error: () => Error): AdminContext {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw error();
  const r = value as Record<string, unknown>;
  return { grant_version: token(r.grant_version, error), restriction_version: token(r.restriction_version, error) };
}
export function resourceAdminContext(value: unknown, error: () => Error): ResourceAdminContext {
  return { ...adminContext(value, error), resource_version: token((value as Record<string, unknown>).resource_version, error) };
}
export function adminMutationArgs(value: AdminFormInput, error: () => Error) {
  return { p_expected_grant_version: token(value.expected_grant_version, error), p_expected_restriction_version: token(value.expected_restriction_version, error) };
}
export function resourceAdminMutationArgs(value: AdminFormInput, error: () => Error) {
  return { ...adminMutationArgs(value, error), p_expected_resource_version: token(value.expected_resource_version, error) };
}
