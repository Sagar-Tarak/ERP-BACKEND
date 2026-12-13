import {
  assertDelegation,
  auditAccess,
} from "../../core/access/access.service";
import { prisma } from "../../db/prisma";
import { runInTransaction } from "../../db/after-commit";
import { AppError } from "../../shared/http/errors";
import type { CreateInvitationInput } from "./companies.schema";

export async function listInvitations(
  companyId: string,
  pagination: { skip?: number; take?: number } = {},
) {
  return prisma.companyInvitations.findMany({
    ...pagination,
    where: { companyId },
    orderBy: { createdAt: "desc" },
  });
}

export async function createInvitation(
  companyId: string,
  invitedBy: string,
  data: CreateInvitationInput,
) {
  const existingMember = await prisma.companyUsers.findFirst({
    where: {
      companyId,
      isActive: true,
      usersCompanyUsersUserIdTousers: { email: data.email },
    },
    select: { id: true },
  });

  if (existingMember) {
    throw AppError.conflict("User is already a member of this company");
  }

  const token =
    crypto.randomUUID().replace(/-/g, "") +
    crypto.randomUUID().replace(/-/g, "");
  const expiresAt = new Date(
    Date.now() + data.expiresInDays * 24 * 60 * 60 * 1000,
  );

  return runInTransaction(
    async (tx) => {
      await assertDelegation(tx, companyId, invitedBy, data.role);
      const invite = await tx.companyInvitations.create({
        data: {
          id: crypto.randomUUID(),
          companyId,
          email: data.email,
          role: data.role,
          token,
          status: "pending",
          invitedBy,
          expiresAt,
        },
      });
      await auditAccess(
        tx,
        companyId,
        invitedBy,
        {},
        { invitationId: invite.id, role: data.role },
      );
      return invite;
    },
    { isolationLevel: "Serializable" },
  );
}

export async function revokeInvitation(
  companyId: string,
  invitationId: string,
) {
  const result = await prisma.companyInvitations.updateMany({
    where: { id: invitationId, companyId, status: "pending" },
    data: { status: "revoked", updatedAt: new Date() },
  });
  if (result.count !== 1) {
    throw AppError.notFound("Pending invitation not found");
  }

  return prisma.companyInvitations.findUniqueOrThrow({
    where: { id: invitationId },
  });
}

export async function acceptInvitation(
  token: string,
  user: { id: string; email: string },
) {
  const invite = await prisma.companyInvitations.findUnique({
    where: { token },
  });

  if (!invite) throw AppError.notFound("Invalid invitation token");
  if (invite.status !== "pending") {
    throw AppError.badRequest(`Invitation is ${invite.status}`);
  }
  if (invite.expiresAt < new Date()) {
    await prisma.companyInvitations.update({
      where: { id: invite.id },
      data: { status: "expired", updatedAt: new Date() },
    });
    throw AppError.badRequest("Invitation has expired");
  }
  if (invite.email.toLowerCase() !== user.email.toLowerCase()) {
    throw AppError.forbidden("This invitation was sent to a different email");
  }

  return runInTransaction(
    async (tx) => {
      await assertDelegation(
        tx,
        invite.companyId,
        invite.invitedBy,
        invite.role,
      );
      const existing = await tx.companyUsers.findUnique({
        where: {
          companyId_userId: { companyId: invite.companyId, userId: user.id },
        },
      });
      if (existing)
        throw AppError.conflict(
          "Membership already exists; an administrator must update it",
        );
      await tx.companies.update({
        where: { id: invite.companyId },
        data: { authorityRevision: { increment: 1 } },
      });
      await auditAccess(
        tx,
        invite.companyId,
        user.id,
        {},
        { invitationId: invite.id, role: invite.role },
      );
      const acceptedAt = new Date();
      const claimed = await tx.companyInvitations.updateMany({
        where: {
          id: invite.id,
          status: "pending",
          expiresAt: { gt: acceptedAt },
        },
        data: {
          status: "accepted",
          acceptedAt,
          updatedAt: acceptedAt,
        },
      });
      if (claimed.count !== 1) {
        throw AppError.conflict(
          "Invitation is no longer pending or has expired",
        );
      }

      return tx.companyUsers.upsert({
        where: {
          companyId_userId: { companyId: invite.companyId, userId: user.id },
        },
        create: {
          id: crypto.randomUUID(),
          companyId: invite.companyId,
          userId: user.id,
          role: invite.role,
          isActive: true,
          invitedBy: invite.invitedBy,
        },
        update: {
          role: invite.role,
          isActive: true,
          updatedAt: new Date(),
        },
      });
    },
    { isolationLevel: "Serializable" },
  );
}
