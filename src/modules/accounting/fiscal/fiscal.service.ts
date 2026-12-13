import { prisma } from "../../../db/prisma";
import { runInTransaction } from "../../../db/after-commit";
import { executeQuery } from "../../../shared/db/query-engine";
import { AppError } from "../../../shared/http/errors";
import { recordAuditLog } from "../../platform/platform.service";

const queryConfig = {
  model: "financialYears",
  tenantScoped: true,
  defaultSort: { field: "startDate", direction: "desc" as const },
  columns: [
    { field: "name", type: "string" as const, searchable: true },
    { field: "isActive", type: "boolean" as const, filterable: true },
  ],
};
const audit = (
  companyId: string,
  userId: string,
  action: "create" | "update",
  recordId: string,
  metadata: Record<string, unknown>,
) =>
  recordAuditLog({
    companyId,
    userId,
    action,
    tableName: "financial_years",
    recordId,
    metadata,
  });

export function listYears(companyId: string, query: Record<string, unknown>) {
  return executeQuery(queryConfig, companyId, query, {
    include: { financialPeriods: { orderBy: { periodNumber: "asc" } } },
  });
}
export async function createYear(
  companyId: string,
  userId: string,
  input: { name: string; startDate: Date; endDate: Date },
) {
  const year = await runInTransaction(async (tx) => {
    const overlap = await tx.financialYears.findFirst({
      where: {
        companyId,
        startDate: { lte: input.endDate },
        endDate: { gte: input.startDate },
      },
    });
    if (overlap)
      throw AppError.conflict("Financial year overlaps an existing year");
    const created = await tx.financialYears.create({
      data: {
        id: crypto.randomUUID(),
        companyId,
        name: input.name,
        startDate: input.startDate,
        endDate: input.endDate,
        createdBy: userId,
      },
    });
    const periods = [];
    for (let month = 0; month < 12; month++) {
      const start = new Date(input.startDate);
      start.setMonth(start.getMonth() + month, 1);
      if (start > input.endDate) break;
      const end = new Date(start);
      end.setMonth(end.getMonth() + 1, 0);
      if (end > input.endDate) end.setTime(input.endDate.getTime());
      periods.push({
        id: crypto.randomUUID(),
        companyId,
        financialYearId: created.id,
        periodNumber: month + 1,
        name: start.toLocaleString("en", { month: "long" }),
        startDate: start,
        endDate: end,
      });
    }
    await tx.financialPeriods.createMany({ data: periods });
    return created;
  });
  await audit(companyId, userId, "create", year.id, {
    event: "fiscal_year_created",
  });
  return year;
}
async function getYear(companyId: string, id: string) {
  const year = await prisma.financialYears.findFirst({
    where: { id, companyId },
  });
  if (!year) throw AppError.notFound("Financial year not found");
  return year;
}
export async function activateYear(
  companyId: string,
  userId: string,
  id: string,
) {
  const year = await runInTransaction(async (tx) => {
    await getYear(companyId, id);
    await tx.financialYears.updateMany({
      where: { companyId },
      data: { isActive: false },
    });
    return tx.financialYears.update({
      where: { id },
      data: { isActive: true },
    });
  });
  await audit(companyId, userId, "update", id, {
    event: "fiscal_year_activated",
  });
  return year;
}
export async function lockYear(companyId: string, userId: string, id: string) {
  const year = await getYear(companyId, id);
  if (year.isClosed)
    throw AppError.conflict("Closed financial year cannot be locked");
  const result = await prisma.financialYears.update({
    where: { id },
    data: { isLocked: true, lockedBy: userId, lockedAt: new Date() },
  });
  await audit(companyId, userId, "update", id, { event: "fiscal_year_locked" });
  return result;
}
export async function closeYear(companyId: string, userId: string, id: string) {
  await getYear(companyId, id);
  const result = await prisma.financialYears.update({
    where: { id },
    data: {
      isClosed: true,
      isLocked: true,
      closedBy: userId,
      closedAt: new Date(),
      lockedBy: userId,
      lockedAt: new Date(),
    },
  });
  await audit(companyId, userId, "update", id, { event: "fiscal_year_closed" });
  return result;
}
export async function setPeriodLock(
  companyId: string,
  userId: string,
  yearId: string,
  periodId: string,
  locked: boolean,
) {
  const year = await getYear(companyId, yearId);
  if (year.isClosed)
    throw AppError.conflict("Closed financial year cannot change periods");
  const period = await prisma.financialPeriods.findFirst({
    where: { id: periodId, companyId, financialYearId: yearId },
  });
  if (!period) throw AppError.notFound("Financial period not found");
  const result = await prisma.financialPeriods.update({
    where: { id: periodId },
    data: {
      isLocked: locked,
      lockedBy: locked ? userId : null,
      lockedAt: locked ? new Date() : null,
    },
  });
  await audit(companyId, userId, "update", periodId, {
    event: locked ? "fiscal_period_locked" : "fiscal_period_unlocked",
  });
  return result;
}
