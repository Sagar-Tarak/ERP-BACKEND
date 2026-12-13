import { prisma } from "../../db/prisma";
import { runInTransaction } from "../../db/after-commit";
import { resolveAuthority } from "./resolve-authority";
export async function loadAuthority(userId: string) {
  return runInTransaction(
    async (tx) => {
      const platform = await tx.platformAdmins.findUnique({
        where: { userId },
      });
      const memberships = await tx.companyUsers.findMany({
        where: { userId, isActive: true, companies: { isActive: true } },
        include: { companies: { include: { accessRoles: true } } },
      });
      const member =
        memberships.find((m) => m.isPrimary) ??
        (memberships.length === 1 ? memberships[0] : undefined);
      const authority = resolveAuthority({
        isSuperAdmin: platform?.isSuperAdmin === true,
        role: member?.role,
        enabledModules: member?.companies.enabledModules,
        granularEntitlements: member?.companies.workflowConfig != null,
        roleGrants: member?.companies.accessRoles.find(
          (r) => r.role === member.role,
        )?.permissions,
        directDenials: member?.directDenials,
        active: Boolean(member),
      });
      return {
        authority,
        member,
        memberships,
        contextError:
          !member && memberships.length > 1
            ? "Primary company must be assigned by a platform administrator"
            : null,
      };
    },
    { isolationLevel: "RepeatableRead" },
  );
}
export type AuthoritySnapshot = Awaited<ReturnType<typeof loadAuthority>>;
export async function isPlatformAdmin(userId: string) {
  return (
    (await prisma.platformAdmins.findUnique({ where: { userId } }))
      ?.isSuperAdmin === true
  );
}
