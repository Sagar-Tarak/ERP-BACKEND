import {
  assertDelegation,
  claimRevision,
  auditAccess,
} from "../../core/access/access.service";
import { auth } from "../../lib/auth";
import { prisma } from "../../db/prisma";
import { Prisma } from "../../generated/prisma/client";
import { AppError } from "../../shared/http/errors";
import { PERMISSION_BY_KEY } from "../../core/access/access-catalog";
import { resolveAuthority } from "../../core/access/resolve-authority";
import { recordAuditLog } from "../platform/platform.service";
import { afterCommit, runInTransaction } from "../../db/after-commit";
import type {
  CreateCompanyUserInput,
  UpdateMemberInput,
} from "./companies.schema";

export async function listMembers(
  companyId: string,
  pagination: { skip?: number; take?: number } = {},
) {
  const rows = await prisma.companyUsers.findMany({
    ...pagination,
    where: { companyId },
    include: {
      usersCompanyUsersUserIdTousers: {
        select: { name: true, email: true, image: true },
      },
    },
    orderBy: { usersCompanyUsersUserIdTousers: { name: "asc" } },
  });

  return rows.map((row) => ({
    id: row.id,
    userId: row.userId,
    role: row.role,
    isActive: row.isActive,
    joinedAt: row.joinedAt,
    name: row.usersCompanyUsersUserIdTousers.name,
    email: row.usersCompanyUsersUserIdTousers.email,
    image: row.usersCompanyUsersUserIdTousers.image,
  }));
}

export async function updateMember(
  companyId: string,
  memberId: string,
  data: UpdateMemberInput & { directDenials?: string[]; isPrimary?: boolean },
  actorId: string,
) {
  return runInTransaction(
    async (tx) => {
      await claimRevision(tx, companyId, data.revision);
      const target = await tx.companyUsers.findFirst({
        where: { id: memberId, companyId },
      });
      if (!target) throw AppError.notFound("Member not found");

      await assertDelegation(tx, companyId, actorId, target.role);
      if (data.role && data.role !== target.role) {
        await assertDelegation(tx, companyId, actorId, data.role);
      }
      if (data.isPrimary !== undefined) {
        if (
          !(await tx.platformAdmins.findUnique({ where: { userId: actorId } }))
            ?.isSuperAdmin
        )
          throw AppError.forbidden();
      }
      if (data.directDenials) {
        const company = await tx.companies.findUniqueOrThrow({
          where: { id: companyId },
          select: { enabledModules: true, workflowConfig: true },
        });
        const access = resolveAuthority({
          isSuperAdmin: false,
          enabledModules: company.enabledModules,
          granularEntitlements: company.workflowConfig != null,
        });
        for (const key of new Set([
          ...target.directDenials,
          ...data.directDenials,
        ])) {
          const definition = PERMISSION_BY_KEY.get(key);
          if (
            (!definition || !access.canModule(definition.entitlement)) &&
            target.directDenials.includes(key) !==
              data.directDenials.includes(key)
          )
            throw AppError.forbidden(
              "Cannot change permissions for a disabled module",
            );
        }
      }
      if (data.isPrimary)
        await tx.companyUsers.updateMany({
          where: { userId: target.userId, isPrimary: true },
          data: { isPrimary: false },
        });
      if (
        target.role === "owner" &&
        target.isActive &&
        ((data.role && data.role !== "owner") || data.isActive === false)
      ) {
        const ownerCount = await tx.companyUsers.count({
          where: { companyId, role: "owner", isActive: true },
        });
        if (ownerCount <= 1) {
          throw AppError.badRequest(
            "Company must have at least one active owner",
          );
        }
      }

      const { revision, ...changes } = data;
      const updated = await tx.companyUsers.update({
        where: { id: memberId },
        data: { ...changes, updatedAt: new Date() },
      });
      await auditAccess(
        tx,
        companyId,
        actorId,
        {
          memberId,
          role: target.role,
          isActive: target.isActive,
          directDenials: target.directDenials,
          isPrimary: target.isPrimary,
        },
        { memberId, ...data },
      );
      return updated;
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );
}

export async function createCompanyUser(
  companyId: string,
  actorUserId: string,
  data: CreateCompanyUserInput,
) {
  const company = await prisma.companies.findUnique({
    where: { id: companyId },
    select: { id: true },
  });
  if (!company) throw AppError.notFound("Company not found");

  let existingUser = await prisma.users.findUnique({
    where: { email: data.email },
  });
  if (!existingUser) {
    const created = await auth.api.signUpEmail({
      body: { name: data.name, email: data.email, password: data.password },
    });
    existingUser = await prisma.users.findUnique({
      where: { id: created.user.id },
    });
    if (!existingUser) {
      throw new Error("User was not found after Better Auth signup");
    }
  }

  return runInTransaction(async (tx) => {
    const existingMember = await tx.companyUsers.findFirst({
      where: { companyId, userId: existingUser.id },
      select: { id: true },
    });
    if (existingMember) {
      throw AppError.conflict("User is already a member of this company");
    }

    const created = await tx.companyUsers.create({
      data: {
        id: crypto.randomUUID(),
        companyId,
        userId: existingUser.id,
        role: data.role,
        isActive: true,
        invitedBy: actorUserId,
      },
    });

    await tx.companies.update({
      where: { id: companyId },
      data: { authorityRevision: { increment: 1 } },
    });
    await auditAccess(
      tx,
      companyId,
      actorUserId,
      {},
      { memberId: created.id, role: data.role },
    );
    afterCommit(() =>
      recordAuditLog({
        companyId,
        userId: actorUserId,
        action: "create",
        tableName: "company_users",
        recordId: created.id,
        newValues: { email: data.email, role: data.role },
      }),
    );

    return {
      ...created,
      name: existingUser.name,
      email: data.email,
      image: existingUser.image,
    };
  });
}
