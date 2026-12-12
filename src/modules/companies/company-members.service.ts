import { auth } from "../../lib/auth";
import { prisma } from "../../db/prisma";
import { Prisma } from "../../generated/prisma/client";
import { AppError } from "../../shared/http/errors";
import { recordAuditLog } from "../platform/platform.service";
import { afterCommit, withAfterCommit } from "../../db/after-commit";
import type { CreateCompanyUserInput, UpdateMemberInput } from "./companies.schema";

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
  data: UpdateMemberInput,
) {
  return prisma.$transaction(
    async (tx) => {
      const target = await tx.companyUsers.findFirst({
        where: { id: memberId, companyId },
      });
      if (!target) throw AppError.notFound("Member not found");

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

      return tx.companyUsers.update({
        where: { id: memberId },
        data: { ...data, updatedAt: new Date() },
      });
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

  return withAfterCommit(() =>
    prisma.$transaction(async (tx) => {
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
    }),
  );
}
