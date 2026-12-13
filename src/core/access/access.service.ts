import { prisma } from "../../db/prisma";
import { runInTransaction } from "../../db/after-commit";
import type { Prisma } from "../../generated/prisma/client";
import { AppError } from "../../shared/http/errors";
import { ACCESS_MODULES, PERMISSIONS } from "./access-catalog";
import { resolveAuthority } from "./resolve-authority";
import { buildUserNavigation } from "../../config/navigation";
import type { PolicyInput, PreviewAccessInput } from "./access.schema";
import type { CompanyRole } from "../../config/permissions";
import {
  workflowPolicySchema,
  WORKFLOW_PRESETS,
  type WorkflowPolicy,
} from "./workflow-policy";
import { assertGrantWithinAuthority } from "./role-grants";

function mapMemberAccess(
  company: {
    isActive: boolean;
    enabledModules: string[];
    workflowConfig: unknown;
    accessRoles: { role: CompanyRole; permissions: string[] }[];
  },
  member: {
    id: string;
    userId: string;
    role: CompanyRole;
    isActive: boolean;
    isPrimary: boolean;
    directDenials: string[];
    usersCompanyUsersUserIdTousers: { name: string; email: string };
  },
) {
  const inherited =
    company.accessRoles.find((r) => r.role === member.role)?.permissions ?? [];
  const authority = resolveAuthority({
    isSuperAdmin: false,
    role: member.role,
    roleGrants: inherited,
    directDenials: member.directDenials,
    enabledModules: company.enabledModules,
    granularEntitlements: company.workflowConfig != null,
    active: company.isActive && member.isActive,
  });
  return {
    id: member.id,
    userId: member.userId,
    role: member.role,
    isActive: member.isActive,
    isPrimary: member.isPrimary,
    ...member.usersCompanyUsersUserIdTousers,
    inherited,
    directDenials: member.directDenials,
    permissions: authority.permissions,
    unavailable: PERMISSIONS.filter(
      (p) => !authority.permissions.includes(p.key),
    ).map((p) => p.key),
  };
}

export async function getCompanyAccess(companyId: string) {
  return runInTransaction(
    async (tx) => {
      const company = await tx.companies.findUnique({
        where: { id: companyId },
        include: {
          accessRoles: true,
          companyUsers: {
            include: {
              usersCompanyUsersUserIdTousers: {
                select: { name: true, email: true },
              },
            },
          },
        },
      });
      if (!company) throw AppError.notFound("Company not found");
      const members = company.companyUsers.map((member) =>
        mapMemberAccess(company, member),
      );
      const audit = await tx.auditLogs.findMany({
        where: { companyId, tableName: "access_policy" },
        orderBy: { createdAt: "desc" },
        take: 100,
      });
      return {
        revision: company.authorityRevision,
        enabledModules: company.enabledModules,
        workflowPolicy: workflowPolicySchema.parse(
          company.workflowConfig ?? {},
        ),
        granularEntitlements: company.workflowConfig != null,
        workflowPresets: WORKFLOW_PRESETS,
        roles: company.accessRoles,
        catalog: { modules: ACCESS_MODULES, permissions: PERMISSIONS },
        members,
        audit,
      };
    },
    { isolationLevel: "RepeatableRead" },
  );
}
export async function claimRevision(
  tx: Prisma.TransactionClient,
  companyId: string,
  revision: number,
) {
  const changed = await tx.companies.updateMany({
    where: { id: companyId, authorityRevision: revision },
    data: { authorityRevision: { increment: 1 } },
  });
  if (changed.count !== 1)
    throw AppError.conflict("Access changed. Reload and review before saving.");
}
export async function auditAccess(
  tx: Prisma.TransactionClient,
  companyId: string,
  userId: string,
  oldValues: Prisma.InputJsonValue,
  newValues: Prisma.InputJsonValue,
) {
  await tx.auditLogs.create({
    data: {
      id: crypto.randomUUID(),
      companyId,
      userId,
      action: "update",
      tableName: "access_policy",
      recordId: companyId,
      oldValues,
      newValues,
    },
  });
}
export async function getMemberEffectiveAccess(
  companyId: string,
  memberId: string,
) {
  return runInTransaction(
    async (tx) => {
      const company = await tx.companies.findUnique({
        where: { id: companyId },
        include: { accessRoles: true },
      });
      if (!company) throw AppError.notFound("Company not found");
      const member = await tx.companyUsers.findFirst({
        where: { id: memberId, companyId },
        include: {
          usersCompanyUsersUserIdTousers: {
            select: { name: true, email: true },
          },
        },
      });
      if (!member) throw AppError.notFound("Member not found");
      const mapped = mapMemberAccess(company, member);
      return {
        revision: company.authorityRevision,
        ...mapped,
        enabledModules: company.enabledModules,
        navigation: buildUserNavigation(mapped.permissions, false),
      };
    },
    { isolationLevel: "RepeatableRead" },
  );
}

export async function previewCompanyAccess(
  companyId: string,
  input: PreviewAccessInput,
) {
  const company = await prisma.companies.findUnique({
    where: { id: companyId },
    include: { accessRoles: true },
  });
  if (!company) throw AppError.notFound("Company not found");
  const roleGrants =
    input.rolePermissions ??
    company.accessRoles.find((r) => r.role === input.role)?.permissions ??
    [];
  const enabledModules = input.enabledModules ?? company.enabledModules;
  const authority = resolveAuthority({
    isSuperAdmin: false,
    role: input.role,
    roleGrants,
    directDenials: input.directDenials ?? [],
    enabledModules,
    granularEntitlements: company.workflowConfig != null,
    active: company.isActive && (input.isActive ?? true),
  });
  return {
    role: input.role,
    enabledModules: authority.enabledModules,
    permissions: authority.permissions,
    unavailable: PERMISSIONS.filter(
      (p) => !authority.permissions.includes(p.key),
    ).map((p) => p.key),
    navigation: buildUserNavigation(authority.permissions, false),
  };
}

export async function updateCompanyPolicy(
  companyId: string,
  userId: string,
  input: PolicyInput,
) {
  await runInTransaction(async (tx) => {
    const company = await tx.companies.findUnique({
      where: { id: companyId },
    });
    if (!company) throw AppError.notFound("Company not found");
    await claimRevision(tx, companyId, input.revision);
    const before = await tx.companyAccessRoles.findMany({
      where: { companyId },
    });
    await tx.companies.update({
      where: { id: companyId },
      data: { enabledModules: input.enabledModules },
    });
    for (const role of input.roles)
      await tx.companyAccessRoles.upsert({
        where: { companyId_role: { companyId, role: role.role } },
        create: { companyId, ...role },
        update: { permissions: role.permissions },
      });
    await auditAccess(
      tx,
      companyId,
      userId,
      { enabledModules: company.enabledModules, roles: before },
      input,
    );
  });
  return getCompanyAccess(companyId);
}

export async function updateCompanyModules(
  companyId: string,
  userId: string,
  input: {
    revision: number;
    enabledModules: string[];
    workflowPolicy: WorkflowPolicy;
  },
) {
  await runInTransaction(async (tx) => {
    const company = await tx.companies.findUnique({ where: { id: companyId } });
    if (!company) throw AppError.notFound("Company not found");
    await claimRevision(tx, companyId, input.revision);
    await tx.companies.update({
      where: { id: companyId },
      data: {
        enabledModules: input.enabledModules,
        workflowConfig: input.workflowPolicy,
      },
    });
    await auditAccess(
      tx,
      companyId,
      userId,
      {
        enabledModules: company.enabledModules,
        workflowPolicy: company.workflowConfig ?? {},
      },
      {
        enabledModules: input.enabledModules,
        workflowPolicy: input.workflowPolicy,
      },
    );
  });
  return getCompanyAccess(companyId);
}

export async function updateCompanyRoles(
  companyId: string,
  userId: string,
  input: {
    revision: number;
    roles: { role: CompanyRole; permissions: string[] }[];
  },
) {
  await runInTransaction(async (tx) => {
    const company = await tx.companies.findUnique({
      where: { id: companyId },
      include: { accessRoles: true },
    });
    if (!company) throw AppError.notFound("Company not found");
    const actor = await tx.companyUsers.findUnique({
      where: { companyId_userId: { companyId, userId } },
    });
    if (!actor || !actor.isActive || !company.isActive)
      throw AppError.forbidden();
    const actorAuthority = resolveAuthority({
      isSuperAdmin: false,
      enabledModules: company.enabledModules,
      granularEntitlements: company.workflowConfig != null,
      roleGrants: company.accessRoles.find((role) => role.role === actor.role)
        ?.permissions,
      directDenials: actor.directDenials,
    });
    if (!actorAuthority.can("members:manage")) throw AppError.forbidden();
    const moduleAuthority = resolveAuthority({
      isSuperAdmin: false,
      enabledModules: company.enabledModules,
      granularEntitlements: company.workflowConfig != null,
    });
    for (const role of input.roles) {
      const existing =
        company.accessRoles.find((item) => item.role === role.role)
          ?.permissions ?? [];
      assertGrantWithinAuthority(
        existing,
        role.permissions,
        actorAuthority.can,
      );
      for (const permission of PERMISSIONS) {
        if (
          !moduleAuthority.canModule(permission.entitlement) &&
          existing.includes(permission.key) !==
            role.permissions.includes(permission.key)
        )
          throw AppError.forbidden(
            "Cannot change permissions for a disabled module",
          );
      }
    }
    await claimRevision(tx, companyId, input.revision);
    const before = await tx.companyAccessRoles.findMany({
      where: { companyId },
    });
    for (const role of input.roles) {
      await tx.companyAccessRoles.upsert({
        where: { companyId_role: { companyId, role: role.role } },
        create: { companyId, ...role },
        update: { permissions: role.permissions },
      });
    }
    await auditAccess(
      tx,
      companyId,
      userId,
      { roles: before },
      { roles: input.roles },
    );
  });
  return getCompanyAccess(companyId);
}
export async function assertDelegation(
  tx: Prisma.TransactionClient,
  companyId: string,
  actorId: string,
  role: CompanyRole,
) {
  if (
    (await tx.platformAdmins.findUnique({ where: { userId: actorId } }))
      ?.isSuperAdmin
  )
    return;
  const actor = await tx.companyUsers.findUnique({
    where: { companyId_userId: { companyId, userId: actorId } },
    include: { companies: { include: { accessRoles: true } } },
  });
  if (!actor || !actor.isActive || !actor.companies.isActive)
    throw AppError.forbidden();
  const access = resolveAuthority({
    isSuperAdmin: false,
    roleGrants: actor.companies.accessRoles.find((r) => r.role === actor.role)
      ?.permissions,
    directDenials: actor.directDenials,
    enabledModules: actor.companies.enabledModules,
    granularEntitlements: actor.companies.workflowConfig != null,
  });
  const target = actor.companies.accessRoles.find((r) => r.role === role);
  const targetAccess = target
    ? resolveAuthority({
        isSuperAdmin: false,
        role,
        roleGrants: target.permissions,
        enabledModules: actor.companies.enabledModules,
        granularEntitlements: actor.companies.workflowConfig != null,
      })
    : null;
  if (
    !access.can("members:manage") ||
    !targetAccess ||
    targetAccess.permissions.some((p) => !access.can(p)) ||
    (role === "owner" && actor.role !== "owner")
  )
    throw AppError.forbidden("Cannot delegate access beyond your authority");
}
