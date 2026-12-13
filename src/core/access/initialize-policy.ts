import {
  DEFAULT_ROLE_PERMISSIONS,
  type CompanyRole,
} from "../../config/permissions";
import { PERMISSION_BY_KEY } from "./access-catalog";
import type { Prisma } from "../../generated/prisma/client";
// Templates are used only when provisioning/backfilling, never when authorizing requests.
export function defaultPermissions(role: CompanyRole) {
  const permissions = new Set(DEFAULT_ROLE_PERMISSIONS[role]);
  if (permissions.has("masters:accounts:write"))
    permissions.add("masters:accounts:delete");
  if (permissions.has("masters:inventory:delete"))
    permissions.add("masters:warehouse:delete");
  for (const key of permissions)
    for (const dependency of PERMISSION_BY_KEY.get(key)?.dependencies ?? [])
      permissions.add(dependency);
  return [...permissions];
}
export async function initializePolicy(
  tx: Prisma.TransactionClient,
  companyId: string,
) {
  for (const role of Object.keys(DEFAULT_ROLE_PERMISSIONS) as CompanyRole[]) {
    await tx.companyAccessRoles.upsert({
      where: { companyId_role: { companyId, role } },
      create: { companyId, role, permissions: defaultPermissions(role) },
      update: {},
    });
  }
}
