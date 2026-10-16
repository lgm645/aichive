import type { AdminContext, ResourceAdminContext } from "../auth/admin-freshness";

export function AdminFields({ context }: { context: AdminContext | ResourceAdminContext }) {
  return <><input type="hidden" name="expected_grant_version" value={context.grant_version} />
    <input type="hidden" name="expected_restriction_version" value={context.restriction_version} />
    {"resource_version" in context && <input type="hidden" name="expected_resource_version" value={context.resource_version} />}</>;
}
