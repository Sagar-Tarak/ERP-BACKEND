import { auth } from "../../lib/auth";
import { prisma } from "../../db/prisma";
import { Prisma } from "../../generated/prisma/client";
import type {
  companies,
  companyInvitations,
  companyUsers,
} from "../../generated/prisma/client";
import { AppError } from "../../shared/http/errors";
import { recordAuditLog } from "../platform/platform.service";
import { afterCommit, withAfterCommit } from "../../db/after-commit";
import { seedDefaultAccountingSetup } from "./accounting-settings.service";
import type {
  CreateCompanyInput,
  CreateCompanyUserInput,
  CreateInvitationInput,
  UpdateCompanyInput,
  UpdateMemberInput,
} from "./companies.schema";

function mapCompany(row: companies) {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    logoUrl: row.logo,
    email: row.email,
    phone: row.phone,
    website: row.website,
    addressLine1: row.addressLine1,
    addressLine2: row.addressLine2,
    city: row.city,
    state: row.state,
    country: row.country,
    postalCode: row.postalCode,
    taxNumber: row.taxNumber,
    defaultCurrency: row.defaultCurrency,
    timezone: row.timezone,
    fiscalYearStart: row.fiscalYearStart,
    dateFormat: row.dateFormat,
    isActive: row.isActive,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function listAllCompanies(
  pagination: { skip?: number; take?: number } = {},
) {
  const rows = await prisma.companies.findMany({
    ...pagination,
    orderBy: { name: "asc" },
  });
  return rows.map(mapCompany);
}

export async function getPlatformStats() {
  const [
    totalCompanies,
    activeCompanies,
    totalUsers,
    pendingInvitations,
    recentCompanies,
  ] = await Promise.all([
    prisma.companies.count(),
    prisma.companies.count({ where: { isActive: true } }),
    prisma.users.count(),
    prisma.companyInvitations.count({ where: { status: "pending" } }),
    prisma.companies.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
  ]);

  return {
    totalCompanies,
    activeCompanies,
    suspendedCompanies: Math.max(0, totalCompanies - activeCompanies),
    totalUsers,
    pendingInvitations,
    recentCompanies: recentCompanies.map(mapCompany),
  };
}

export async function listUserCompanies(userId: string) {
  const rows = await prisma.companyUsers.findMany({
    where: {
      userId: userId,
      isActive: true,
      companies: { isActive: true },
    },
    include: {
      companies: true,
    },
    orderBy: {
      companies: { name: "asc" },
    },
  });

  return rows.map((row) => ({
    company: mapCompany(row.companies),
    role: row.role,
    joinedAt: row.joinedAt,
  }));
}

export async function createCompany(userId: string, data: CreateCompanyInput) {
  const existing = await prisma.companies.findUnique({
    where: { slug: data.slug },
    select: { id: true },
  });

  if (existing) {
    throw AppError.conflict(`Company slug '${data.slug}' is already taken`);
  }

  const companyId = crypto.randomUUID();

  const company = await prisma.$transaction(async (tx) => {
    const created = await tx.companies.create({
      data: {
        id: companyId,
        ...data,
      },
    });

    await tx.companyUsers.create({
      data: {
        id: crypto.randomUUID(),
        companyId: companyId,
        userId: userId,
        role: "owner",
        isActive: true,
      },
    });

    await seedDefaultAccountingSetup(companyId, userId, tx);

    return created;
  });

  return mapCompany(company);
}

export async function getCompanyById(companyId: string) {
  const company = await prisma.companies.findUnique({
    where: { id: companyId },
  });

  if (!company) throw AppError.notFound("Company not found");
  return mapCompany(company);
}

export async function updateCompany(
  companyId: string,
  data: UpdateCompanyInput,
) {
  const existing = await prisma.companies.findUnique({
    where: { id: companyId },
    select: { id: true },
  });
  if (!existing) throw AppError.notFound("Company not found");

  const updated = await prisma.companies.update({
    where: { id: companyId },
    data: {
      ...data,
      updatedAt: new Date(),
    },
  });

  return mapCompany(updated);
}

export async function setCompanyStatus(companyId: string, isActive: boolean) {
  const existing = await prisma.companies.findUnique({
    where: { id: companyId },
    select: { id: true },
  });
  if (!existing) throw AppError.notFound("Company not found");

  const updated = await prisma.companies.update({
    where: { id: companyId },
    data: { isActive: isActive, updatedAt: new Date() },
  });

  return mapCompany(updated);
}

// ─── Members ──────────────────────────────────────────────────────────────────

export async function listMembers(
  companyId: string,
  pagination: { skip?: number; take?: number } = {},
) {
  const rows = await prisma.companyUsers.findMany({
    ...pagination,
    where: { companyId: companyId },
    include: {
      usersCompanyUsersUserIdTousers: {
        select: { name: true, email: true, image: true },
      },
    },
    orderBy: {
      usersCompanyUsersUserIdTousers: { name: "asc" },
    },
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
  const updated = await prisma.$transaction(
    async (tx) => {
      const target = await tx.companyUsers.findFirst({
        where: { id: memberId, companyId: companyId },
      });
      if (!target) throw AppError.notFound("Member not found");

      // Prevent demoting or deactivating the last active owner.
      if (
        target.role === "owner" &&
        target.isActive &&
        ((data.role && data.role !== "owner") || data.isActive === false)
      ) {
        const ownerCount = await tx.companyUsers.count({
          where: { companyId: companyId, role: "owner", isActive: true },
        });
        if (ownerCount <= 1) {
          throw AppError.badRequest(
            "Company must have at least one active owner",
          );
        }
      }

      return tx.companyUsers.update({
        where: { id: memberId },
        data: {
          ...(data.role !== undefined ? { role: data.role } : {}),
          ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
          updatedAt: new Date(),
        },
      });
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );

  return updated;
}

// ─── Invitations ──────────────────────────────────────────────────────────────

export async function listInvitations(
  companyId: string,
  pagination: { skip?: number; take?: number } = {},
) {
  const rows = await prisma.companyInvitations.findMany({
    ...pagination,
    where: { companyId: companyId },
    orderBy: { createdAt: "desc" },
  });
  return rows;
}

export async function createInvitation(
  companyId: string,
  invitedBy: string,
  data: CreateInvitationInput,
) {
  const existingMember = await prisma.companyUsers.findFirst({
    where: {
      companyId: companyId,
      isActive: true,
      usersCompanyUsersUserIdTousers: {
        email: data.email,
      },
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

  const created = await prisma.companyInvitations.create({
    data: {
      id: crypto.randomUUID(),
      companyId: companyId,
      email: data.email,
      role: data.role,
      token,
      status: "pending",
      invitedBy: invitedBy,
      expiresAt: expiresAt,
    },
  });

  return created;
}

export async function revokeInvitation(
  companyId: string,
  invitationId: string,
) {
  const existing = await prisma.companyInvitations.findFirst({
    where: {
      id: invitationId,
      companyId: companyId,
      status: "pending",
    },
    select: { id: true },
  });

  if (!existing) throw AppError.notFound("Pending invitation not found");

  const result = await prisma.companyInvitations.updateMany({
    where: { id: existing.id, companyId: companyId, status: "pending" },
    data: { status: "revoked", updatedAt: new Date() },
  });
  if (result.count !== 1)
    throw AppError.conflict("Invitation is no longer pending");

  return prisma.companyInvitations.findUniqueOrThrow({
    where: { id: existing.id },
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

  const member = await withAfterCommit(() =>
    prisma.$transaction(async (tx) => {
      const acceptedAt = new Date();
      const claimed = await tx.companyInvitations.updateMany({
        where: {
          id: invite.id,
          status: "pending",
          expiresAt: { gt: acceptedAt },
        },
        data: {
          status: "accepted",
          acceptedAt: acceptedAt,
          updatedAt: acceptedAt,
        },
      });
      if (claimed.count !== 1) {
        throw AppError.conflict(
          "Invitation is no longer pending or has expired",
        );
      }

      const upserted = await tx.companyUsers.upsert({
        where: {
          companyId_userId: {
            companyId: invite.companyId,
            userId: user.id,
          },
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

      return upserted;
    }),
  );

  return member;
}

export async function getCompanyDetails(companyId: string) {
  const company = await getCompanyById(companyId);
  const [members, sub] = await Promise.all([
    listMembers(companyId),
    prisma.subscriptions.findFirst({
      where: { companyId: companyId },
      include: {
        plans: {
          select: { name: true, monthlyPrice: true, yearlyPrice: true },
        },
      },
      orderBy: { updatedAt: "desc" },
    }),
  ]);

  return {
    company,
    members,
    subscription: sub
      ? {
          id: sub.id,
          planId: sub.planId,
          planName: sub.plans.name,
          status: sub.status,
          monthlyPrice: sub.plans.monthlyPrice.toString(),
          yearlyPrice: sub.plans.yearlyPrice.toString(),
          currentPeriodStart: sub.currentPeriodStart,
          currentPeriodEnd: sub.currentPeriodEnd,
        }
      : null,
  };
}

export async function createCompanyUser(
  companyId: string,
  actorUserId: string,
  data: CreateCompanyUserInput,
) {
  await getCompanyById(companyId);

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
    if (!existingUser)
      throw new Error("User was not found after Better Auth signup");
  }

  const member = await withAfterCommit(() =>
    prisma.$transaction(async (tx) => {
      const existingMember = await tx.companyUsers.findFirst({
        where: { companyId: companyId, userId: existingUser.id },
        select: { id: true },
      });
      if (existingMember)
        throw AppError.conflict("User is already a member of this company");
      const created = await tx.companyUsers.create({
        data: {
          id: crypto.randomUUID(),
          companyId: companyId,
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

  return member;
}
