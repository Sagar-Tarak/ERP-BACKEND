import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "../../db";
import { users } from "../../db/schema/auth";
import {
  auditLogs,
  companyFeatureOverrides,
  features,
  plans,
  subscriptionHistory,
  subscriptions,
} from "../../db/schema/platform";
import { companies } from "../../db/schema/tenants";
import { AppError } from "../../shared/http/errors";
import type {
  AssignSubscriptionInput,
  CreateFeatureInput,
  CreatePlanInput,
  UpdatePlanInput,
  UpsertFeatureOverrideInput,
} from "./platform.schema";

// ─── Plans ────────────────────────────────────────────────────────────────────

export async function listPlans() {
  return db.select().from(plans).orderBy(asc(plans.sortOrder), asc(plans.name));
}

export async function createPlan(data: CreatePlanInput) {
  const [existing] = await db
    .select({ id: plans.id })
    .from(plans)
    .where(eq(plans.slug, data.slug))
    .limit(1);

  if (existing) {
    throw AppError.conflict(`Plan slug '${data.slug}' already exists`);
  }

  const [created] = await db
    .insert(plans)
    .values({
      id: crypto.randomUUID(),
      name: data.name,
      slug: data.slug,
      description: data.description,
      monthlyPrice: String(data.monthlyPrice),
      yearlyPrice: String(data.yearlyPrice),
      status: data.status,
      sortOrder: data.sortOrder,
      isPublic: data.isPublic,
    })
    .returning();

  return created;
}

export async function updatePlan(id: string, data: UpdatePlanInput) {
  const patch: Record<string, unknown> = { updatedAt: new Date() };
  if (data.name !== undefined) patch.name = data.name;
  if (data.description !== undefined) patch.description = data.description;
  if (data.monthlyPrice !== undefined)
    patch.monthlyPrice = String(data.monthlyPrice);
  if (data.yearlyPrice !== undefined)
    patch.yearlyPrice = String(data.yearlyPrice);
  if (data.status !== undefined) patch.status = data.status;
  if (data.sortOrder !== undefined) patch.sortOrder = data.sortOrder;
  if (data.isPublic !== undefined) patch.isPublic = data.isPublic;

  const [updated] = await db
    .update(plans)
    .set(patch)
    .where(eq(plans.id, id))
    .returning();

  if (!updated) throw AppError.notFound("Plan not found");
  return updated;
}

export async function deletePlan(id: string) {
  const [deleted] = await db
    .delete(plans)
    .where(eq(plans.id, id))
    .returning();
  if (!deleted) throw AppError.notFound("Plan not found");
  return deleted;
}

// ─── Subscriptions ────────────────────────────────────────────────────────────

export async function listSubscriptions() {
  return db
    .select({
      id: subscriptions.id,
      companyId: subscriptions.companyId,
      companyName: companies.name,
      companySlug: companies.slug,
      planId: subscriptions.planId,
      planName: plans.name,
      status: subscriptions.status,
      currentPeriodStart: subscriptions.currentPeriodStart,
      currentPeriodEnd: subscriptions.currentPeriodEnd,
      updatedAt: subscriptions.updatedAt,
    })
    .from(subscriptions)
    .innerJoin(companies, eq(companies.id, subscriptions.companyId))
    .innerJoin(plans, eq(plans.id, subscriptions.planId))
    .orderBy(desc(subscriptions.updatedAt));
}

export async function assignSubscription(
  actorUserId: string,
  data: AssignSubscriptionInput,
) {
  const [company] = await db
    .select({ id: companies.id })
    .from(companies)
    .where(eq(companies.id, data.companyId))
    .limit(1);
  if (!company) throw AppError.notFound("Company not found");

  const [plan] = await db
    .select({ id: plans.id })
    .from(plans)
    .where(eq(plans.id, data.planId))
    .limit(1);
  if (!plan) throw AppError.notFound("Plan not found");

  const now = new Date();
  const periodEnd = new Date(
    now.getTime() + data.periodDays * 24 * 60 * 60 * 1000,
  );

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.companyId, data.companyId))
      .limit(1);

    let subId: string;
    let result;

    if (existing) {
      subId = existing.id;
      const [updated] = await tx
        .update(subscriptions)
        .set({
          planId: data.planId,
          status: data.status,
          currentPeriodStart: now,
          currentPeriodEnd: periodEnd,
          updatedAt: now,
        })
        .where(eq(subscriptions.id, existing.id))
        .returning();
      result = updated;
    } else {
      subId = crypto.randomUUID();
      const [inserted] = await tx
        .insert(subscriptions)
        .values({
          id: subId,
          companyId: data.companyId,
          planId: data.planId,
          status: data.status,
          currentPeriodStart: now,
          currentPeriodEnd: periodEnd,
        })
        .returning();
      result = inserted;
    }

    await tx.insert(subscriptionHistory).values({
      id: crypto.randomUUID(),
      subscriptionId: subId,
      fromPlanId: existing?.planId ?? null,
      toPlanId: data.planId,
      changedBy: actorUserId,
      reason: data.reason,
    });

    return result;
  });
}

// ─── Features & Company Overrides ─────────────────────────────────────────────

export async function listFeatures() {
  return db
    .select()
    .from(features)
    .orderBy(asc(features.category), asc(features.name));
}

export async function createFeature(data: CreateFeatureInput) {
  const [existing] = await db
    .select({ key: features.key })
    .from(features)
    .where(eq(features.key, data.key))
    .limit(1);

  if (existing) {
    throw AppError.conflict(`Feature key '${data.key}' already exists`);
  }

  const [created] = await db.insert(features).values(data).returning();
  return created;
}

export async function listCompanyOverrides(companyId: string) {
  return db
    .select()
    .from(companyFeatureOverrides)
    .where(eq(companyFeatureOverrides.companyId, companyId))
    .orderBy(asc(companyFeatureOverrides.featureKey));
}

export async function upsertCompanyOverride(
  companyId: string,
  actorUserId: string,
  data: UpsertFeatureOverrideInput,
) {
  const [existing] = await db
    .select()
    .from(companyFeatureOverrides)
    .where(
      and(
        eq(companyFeatureOverrides.companyId, companyId),
        eq(companyFeatureOverrides.featureKey, data.featureKey),
      ),
    )
    .limit(1);

  if (existing) {
    const [updated] = await db
      .update(companyFeatureOverrides)
      .set({
        isEnabled: data.isEnabled,
        limitValue: data.limitValue ?? null,
        reason: data.reason,
      })
      .where(eq(companyFeatureOverrides.id, existing.id))
      .returning();
    return updated;
  }

  const [created] = await db
    .insert(companyFeatureOverrides)
    .values({
      id: crypto.randomUUID(),
      companyId,
      featureKey: data.featureKey,
      isEnabled: data.isEnabled,
      limitValue: data.limitValue ?? null,
      reason: data.reason,
      createdBy: actorUserId,
    })
    .returning();
  return created;
}

// ─── Audit Logs ───────────────────────────────────────────────────────────────

export async function listAuditLogs(limit = 100) {
  return db
    .select({
      id: auditLogs.id,
      companyId: auditLogs.companyId,
      userId: auditLogs.userId,
      actorName: users.name,
      actorEmail: users.email,
      action: auditLogs.action,
      tableName: auditLogs.tableName,
      recordId: auditLogs.recordId,
      oldValues: auditLogs.oldValues,
      newValues: auditLogs.newValues,
      createdAt: auditLogs.createdAt,
    })
    .from(auditLogs)
    .leftJoin(users, eq(users.id, auditLogs.userId))
    .orderBy(desc(auditLogs.createdAt))
    .limit(Math.min(limit, 500));
}

export async function recordAuditLog(params: {
  companyId?: string | null;
  userId?: string | null;
  action: "create" | "update" | "delete" | "login" | "logout" | "export" | "approve" | "reject";
  tableName: string;
  recordId: string;
  oldValues?: unknown;
  newValues?: unknown;
}) {
  await db.insert(auditLogs).values({
    id: crypto.randomUUID(),
    companyId: params.companyId ?? null,
    userId: params.userId ?? null,
    action: params.action,
    tableName: params.tableName,
    recordId: params.recordId,
    oldValues: params.oldValues ?? null,
    newValues: params.newValues ?? null,
  });
}
