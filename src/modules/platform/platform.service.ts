import { prisma } from "../../db/prisma";
import {
  Prisma,
  type companyFeatureOverrides,
  type features,
  type plans,
  type subscriptions,
} from "../../generated/prisma/client";
import { AppError } from "../../shared/http/errors";
import { afterCommit, runInTransaction } from "../../db/after-commit";
import type {
  AssignSubscriptionInput,
  CreateFeatureInput,
  CreatePlanInput,
  UpdatePlanInput,
  UpsertFeatureOverrideInput,
} from "./platform.schema";

function mapPlan(row: plans) {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    monthlyPrice: row.monthlyPrice.toString(),
    yearlyPrice: row.yearlyPrice.toString(),
    status: row.status,
    sortOrder: row.sortOrder,
    isPublic: row.isPublic,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function mapSubscription(row: subscriptions) {
  return {
    id: row.id,
    companyId: row.companyId,
    planId: row.planId,
    status: row.status,
    currentPeriodStart: row.currentPeriodStart,
    currentPeriodEnd: row.currentPeriodEnd,
    trialEndsAt: row.trialEndsAt,
    cancelledAt: row.cancelledAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function mapFeatureOverride(row: companyFeatureOverrides) {
  return {
    id: row.id,
    companyId: row.companyId,
    featureKey: row.featureKey,
    isEnabled: row.isEnabled,
    limitValue: row.limitValue,
    reason: row.reason,
    createdBy: row.createdBy,
    createdAt: row.createdAt,
  };
}

// ─── Plans ────────────────────────────────────────────────────────────────────

export async function listPlans() {
  const rows = await prisma.plans.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });
  return rows.map(mapPlan);
}

export async function createPlan(data: CreatePlanInput) {
  const existing = await prisma.plans.findUnique({
    where: { slug: data.slug },
    select: { id: true },
  });

  if (existing) {
    throw AppError.conflict(`Plan slug '${data.slug}' already exists`);
  }

  const created = await prisma.plans.create({
    data: {
      id: crypto.randomUUID(),
      name: data.name,
      slug: data.slug,
      description: data.description,
      monthlyPrice: String(data.monthlyPrice),
      yearlyPrice: String(data.yearlyPrice),
      status: data.status,
      sortOrder: data.sortOrder,
      isPublic: data.isPublic,
    },
  });

  return mapPlan(created);
}

export async function updatePlan(id: string, data: UpdatePlanInput) {
  const existing = await prisma.plans.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!existing) throw AppError.notFound("Plan not found");

  const updated = await prisma.plans.update({
    where: { id },
    data: {
      updatedAt: new Date(),
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.description !== undefined
        ? { description: data.description }
        : {}),
      ...(data.monthlyPrice !== undefined
        ? { monthlyPrice: String(data.monthlyPrice) }
        : {}),
      ...(data.yearlyPrice !== undefined
        ? { yearlyPrice: String(data.yearlyPrice) }
        : {}),
      ...(data.status !== undefined ? { status: data.status } : {}),
      ...(data.sortOrder !== undefined ? { sortOrder: data.sortOrder } : {}),
      ...(data.isPublic !== undefined ? { isPublic: data.isPublic } : {}),
    },
  });

  return mapPlan(updated);
}

export async function deletePlan(id: string) {
  const existing = await prisma.plans.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!existing) throw AppError.notFound("Plan not found");

  const subscriptions = await prisma.subscriptions.count({
    where: { planId: id },
  });
  if (subscriptions > 0) {
    throw AppError.conflict(
      "Plan is assigned to subscriptions and cannot be deleted",
    );
  }

  const deleted = await prisma.plans.delete({
    where: { id },
  });
  return mapPlan(deleted);
}

// ─── Subscriptions ────────────────────────────────────────────────────────────

export async function listSubscriptions() {
  const rows = await prisma.subscriptions.findMany({
    include: {
      companies: { select: { name: true, slug: true } },
      plans: { select: { name: true } },
    },
    orderBy: { updatedAt: "desc" },
  });

  return rows.map((row) => ({
    id: row.id,
    companyId: row.companyId,
    companyName: row.companies.name,
    companySlug: row.companies.slug,
    planId: row.planId,
    planName: row.plans.name,
    status: row.status,
    currentPeriodStart: row.currentPeriodStart,
    currentPeriodEnd: row.currentPeriodEnd,
    updatedAt: row.updatedAt,
  }));
}

export async function assignSubscription(
  actorUserId: string,
  data: AssignSubscriptionInput,
) {
  const [company, plan] = await Promise.all([
    prisma.companies.findUnique({
      where: { id: data.companyId },
      select: { id: true },
    }),
    prisma.plans.findUnique({
      where: { id: data.planId },
      select: { id: true },
    }),
  ]);
  if (!company) throw AppError.notFound("Company not found");
  if (!plan) throw AppError.notFound("Plan not found");

  const now = new Date();
  const periodEnd = new Date(
    now.getTime() + data.periodDays * 24 * 60 * 60 * 1000,
  );

  const result = await runInTransaction(async (tx) => {
    const existing = await tx.subscriptions.findFirst({
      where: { companyId: data.companyId },
    });

    let subId: string;
    let sub: subscriptions;

    if (existing) {
      subId = existing.id;
      sub = await tx.subscriptions.update({
        where: { id: existing.id },
        data: {
          planId: data.planId,
          status: data.status,
          currentPeriodStart: now,
          currentPeriodEnd: periodEnd,
          updatedAt: now,
        },
      });
    } else {
      subId = crypto.randomUUID();
      sub = await tx.subscriptions.create({
        data: {
          id: subId,
          companyId: data.companyId,
          planId: data.planId,
          status: data.status,
          currentPeriodStart: now,
          currentPeriodEnd: periodEnd,
        },
      });
    }

    await tx.subscriptionHistory.create({
      data: {
        id: crypto.randomUUID(),
        subscriptionId: subId,
        fromPlanId: existing?.planId ?? null,
        toPlanId: data.planId,
        changedBy: actorUserId,
        reason: data.reason,
      },
    });

    afterCommit(() =>
      recordAuditLog({
        companyId: data.companyId,
        userId: actorUserId,
        action: "update",
        tableName: "subscriptions",
        recordId: sub.id,
        newValues: data,
      }),
    );
    return sub;
  });

  return mapSubscription(result);
}

// ─── Features & Company Overrides ─────────────────────────────────────────────

export async function listFeatures() {
  const rows = await prisma.features.findMany({
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });
  return rows;
}

export async function createFeature(data: CreateFeatureInput) {
  const existing = await prisma.features.findUnique({
    where: { key: data.key },
    select: { key: true },
  });

  if (existing) {
    throw AppError.conflict(`Feature key '${data.key}' already exists`);
  }

  const created = await prisma.features.create({
    data: {
      key: data.key,
      name: data.name,
      description: data.description,
      category: data.category,
      defaultValue: data.defaultValue,
    },
  });
  return created;
}

export async function listCompanyOverrides(companyId: string) {
  const rows = await prisma.companyFeatureOverrides.findMany({
    where: { companyId: companyId },
    orderBy: { featureKey: "asc" },
  });
  return rows.map(mapFeatureOverride);
}

export async function upsertCompanyOverride(
  companyId: string,
  actorUserId: string,
  data: UpsertFeatureOverrideInput,
) {
  const existing = await prisma.companyFeatureOverrides.findUnique({
    where: {
      companyId_featureKey: {
        companyId: companyId,
        featureKey: data.featureKey,
      },
    },
  });

  if (existing) {
    const updated = await prisma.companyFeatureOverrides.update({
      where: { id: existing.id },
      data: {
        isEnabled: data.isEnabled,
        limitValue: data.limitValue ?? null,
        reason: data.reason,
      },
    });
    return mapFeatureOverride(updated);
  }

  const created = await prisma.companyFeatureOverrides.create({
    data: {
      id: crypto.randomUUID(),
      companyId: companyId,
      featureKey: data.featureKey,
      isEnabled: data.isEnabled,
      limitValue: data.limitValue ?? null,
      reason: data.reason,
      createdBy: actorUserId,
    },
  });
  return mapFeatureOverride(created);
}

// ─── Audit Logs ───────────────────────────────────────────────────────────────

export async function listAuditLogs(limit = 100) {
  const rows = await prisma.auditLogs.findMany({
    include: {
      users: { select: { name: true, email: true } },
    },
    orderBy: { createdAt: "desc" },
    take: Math.min(limit, 500),
  });

  return rows.map((row) => ({
    id: row.id,
    companyId: row.companyId,
    userId: row.userId,
    actorName: row.users?.name ?? null,
    actorEmail: row.users?.email ?? null,
    action: row.action,
    tableName: row.tableName,
    recordId: row.recordId,
    oldValues: row.oldValues,
    newValues: row.newValues,
    createdAt: row.createdAt,
  }));
}

export async function recordAuditLog(params: {
  companyId?: string | null;
  userId?: string | null;
  action:
    | "create"
    | "update"
    | "delete"
    | "login"
    | "logout"
    | "export"
    | "approve"
    | "reject";
  tableName: string;
  recordId: string;
  oldValues?: unknown;
  newValues?: unknown;
}) {
  await prisma.auditLogs.create({
    data: {
      id: crypto.randomUUID(),
      companyId: params.companyId ?? null,
      userId: params.userId ?? null,
      action: params.action,
      tableName: params.tableName,
      recordId: params.recordId,
      oldValues:
        params.oldValues === undefined || params.oldValues === null
          ? Prisma.JsonNull
          : (params.oldValues as Prisma.InputJsonValue),
      newValues:
        params.newValues === undefined || params.newValues === null
          ? Prisma.JsonNull
          : (params.newValues as Prisma.InputJsonValue),
    },
  });
}
