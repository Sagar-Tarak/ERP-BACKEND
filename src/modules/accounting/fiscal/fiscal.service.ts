import type { Prisma } from "../../../generated/prisma/client";
import { runInTransaction } from "../../../db/after-commit";
import { executeQuery } from "../../../shared/db/query-engine";
import { AppError } from "../../../shared/http/errors";
import { getRequestContext } from "../../../shared/context/request-context";
import { monthlyPeriods } from "./fiscal-periods";

const queryConfig = {
  model: "financialYears",
  tenantScoped: true,
  defaultSort: { field: "startDate", direction: "desc" as const },
  columns: [
    { field: "name", type: "string" as const, searchable: true },
    { field: "isActive", type: "boolean" as const, filterable: true },
  ],
};
export function listYears(companyId: string, query: Record<string, unknown>) {
  return executeQuery(queryConfig, companyId, query, {
    include: { financialPeriods: { orderBy: { periodNumber: "asc" } } },
  });
}

async function lockCompany(tx: Prisma.TransactionClient, companyId: string) {
  await tx.$queryRaw`SELECT id FROM companies WHERE id = ${companyId} FOR UPDATE`;
}
async function getYear(
  tx: Prisma.TransactionClient,
  companyId: string,
  id: string,
) {
  const year = await tx.financialYears.findFirst({ where: { id, companyId } });
  if (!year) throw AppError.notFound("Financial year not found");
  return year;
}
async function audit(
  tx: Prisma.TransactionClient,
  companyId: string,
  userId: string,
  recordId: string,
  event: string,
  tableName = "financial_years",
) {
  const ctx = getRequestContext();
  await tx.auditLogs.create({
    data: {
      id: crypto.randomUUID(),
      companyId,
      userId,
      action: event === "fiscal_year_created" ? "create" : "update",
      tableName,
      recordId,
      metadata: { event, requestId: ctx.requestId },
      ipAddress: ctx.ipAddress,
      userAgent: ctx.userAgent,
    },
  });
}
export async function createYear(
  companyId: string,
  userId: string,
  input: { name: string; startDate: Date; endDate: Date },
) {
  const periods = monthlyPeriods(input.startDate, input.endDate);
  return runInTransaction(async (tx) => {
    await lockCompany(tx, companyId);
    const overlap = await tx.financialYears.findFirst({
      where: {
        companyId,
        startDate: { lte: input.endDate },
        endDate: { gte: input.startDate },
      },
    });
    if (overlap)
      throw AppError.conflict("Financial year overlaps an existing year");
    const year = await tx.financialYears.create({
      data: {
        id: crypto.randomUUID(),
        companyId,
        name: input.name,
        startDate: input.startDate,
        endDate: input.endDate,
        createdBy: userId,
      },
    });
    await tx.financialPeriods.createMany({
      data: periods.map((period) => ({
        ...period,
        id: crypto.randomUUID(),
        companyId,
        financialYearId: year.id,
      })),
    });
    await audit(tx, companyId, userId, year.id, "fiscal_year_created");
    return year;
  });
}
export async function activateYear(
  companyId: string,
  userId: string,
  id: string,
) {
  return runInTransaction(async (tx) => {
    await lockCompany(tx, companyId);
    const year = await getYear(tx, companyId, id);
    if (year.isClosed)
      throw AppError.conflict("Closed financial year cannot be activated");
    await tx.financialYears.updateMany({
      where: { companyId, isActive: true },
      data: { isActive: false },
    });
    const updated = await tx.financialYears.update({
      where: { id },
      data: { isActive: true },
    });
    await audit(tx, companyId, userId, id, "fiscal_year_activated");
    return updated;
  });
}
export async function lockYear(companyId: string, userId: string, id: string) {
  return runInTransaction(async (tx) => {
    await lockCompany(tx, companyId);
    const year = await getYear(tx, companyId, id);
    if (year.isClosed)
      throw AppError.conflict("Closed financial year cannot be locked");
    const updated = await tx.financialYears.update({
      where: { id },
      data: { isLocked: true, lockedBy: userId, lockedAt: new Date() },
    });
    await audit(tx, companyId, userId, id, "fiscal_year_locked");
    return updated;
  });
}
export async function closeYear(companyId: string, userId: string, id: string) {
  return runInTransaction(async (tx) => {
    await lockCompany(tx, companyId);
    const year = await getYear(tx, companyId, id);
    if (year.isClosed)
      throw AppError.conflict("Financial year is already closed");
    const now = new Date();
    const updated = await tx.financialYears.update({
      where: { id },
      data: {
        isClosed: true,
        isLocked: true,
        isActive: false,
        closedBy: userId,
        closedAt: now,
        lockedBy: userId,
        lockedAt: now,
      },
    });
    await audit(tx, companyId, userId, id, "fiscal_year_closed");
    return updated;
  });
}
export async function setPeriodLock(
  companyId: string,
  userId: string,
  yearId: string,
  periodId: string,
  locked: boolean,
) {
  return runInTransaction(async (tx) => {
    await lockCompany(tx, companyId);
    const year = await getYear(tx, companyId, yearId);
    if (year.isClosed)
      throw AppError.conflict("Closed financial year cannot change periods");
    const period = await tx.financialPeriods.findFirst({
      where: { id: periodId, companyId, financialYearId: yearId },
    });
    if (!period) throw AppError.notFound("Financial period not found");
    const updated = await tx.financialPeriods.update({
      where: { id: periodId },
      data: {
        isLocked: locked,
        lockedBy: locked ? userId : null,
        lockedAt: locked ? new Date() : null,
      },
    });
    await audit(
      tx,
      companyId,
      userId,
      periodId,
      locked ? "fiscal_period_locked" : "fiscal_period_unlocked",
      "financial_periods",
    );
    return updated;
  });
}
