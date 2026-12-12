import { prisma } from "../../db/prisma";
import { runInTransaction } from "../../db/after-commit";
import type { companies } from "../../generated/prisma/client";
import { AppError } from "../../shared/http/errors";
import { seedDefaultAccountingSetup } from "./accounting-settings.service";
import { listMembers } from "./company-members.service";
import type { CreateCompanyInput, UpdateCompanyInput } from "./companies.schema";

export * from "./company-members.service";
export * from "./company-invitations.service";

function toCompanyResponse(row: companies) {
  const { logo, ...rest } = row;
  return { ...rest, logoUrl: logo };
}

export async function listAllCompanies(
  pagination: { skip?: number; take?: number } = {},
) {
  const rows = await prisma.companies.findMany({
    ...pagination,
    orderBy: { name: "asc" },
  });
  return rows.map(toCompanyResponse);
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
    prisma.companies.findMany({ orderBy: { createdAt: "desc" }, take: 5 }),
  ]);

  return {
    totalCompanies,
    activeCompanies,
    suspendedCompanies: Math.max(0, totalCompanies - activeCompanies),
    totalUsers,
    pendingInvitations,
    recentCompanies: recentCompanies.map(toCompanyResponse),
  };
}

export async function listUserCompanies(userId: string) {
  const rows = await prisma.companyUsers.findMany({
    where: { userId, isActive: true, companies: { isActive: true } },
    include: { companies: true },
    orderBy: { companies: { name: "asc" } },
  });

  return rows.map((row) => ({
    company: toCompanyResponse(row.companies),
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
  const company = await runInTransaction(async (tx) => {
    const created = await tx.companies.create({
      data: { id: companyId, ...data },
    });

    await tx.companyUsers.create({
      data: {
        id: crypto.randomUUID(),
        companyId,
        userId,
        role: "owner",
        isActive: true,
      },
    });

    await seedDefaultAccountingSetup(companyId, userId, tx);
    return created;
  });

  return toCompanyResponse(company);
}

export async function getCompanyById(companyId: string) {
  const company = await prisma.companies.findUnique({
    where: { id: companyId },
  });
  if (!company) throw AppError.notFound("Company not found");
  return toCompanyResponse(company);
}

export async function updateCompany(
  companyId: string,
  data: UpdateCompanyInput,
) {
  await getCompanyById(companyId);
  const updated = await prisma.companies.update({
    where: { id: companyId },
    data: { ...data, updatedAt: new Date() },
  });
  return toCompanyResponse(updated);
}

export async function setCompanyStatus(companyId: string, isActive: boolean) {
  await getCompanyById(companyId);
  const updated = await prisma.companies.update({
    where: { id: companyId },
    data: { isActive, updatedAt: new Date() },
  });
  return toCompanyResponse(updated);
}

export async function getCompanyDetails(companyId: string) {
  const [company, members, sub] = await Promise.all([
    getCompanyById(companyId),
    listMembers(companyId),
    prisma.subscriptions.findFirst({
      where: { companyId },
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
