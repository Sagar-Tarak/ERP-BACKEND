import { prisma } from "../../db/prisma";
import type { DbExecutor } from "../engines/code-generator";
import { AppError } from "../http/errors";

export interface OpenFiscalScope {
  financialYearId: string | null;
  financialPeriodId: string | null;
}

/**
 * Verifies that `postingDate` does not fall inside a locked or closed financial year/period.
 * When `requireConfigured` is true, also requires an active financial year to cover the date.
 */
export async function assertOpenFiscalPeriod(
  companyId: string,
  postingDate: Date,
  options: { executor?: DbExecutor; requireConfigured?: boolean } = {},
): Promise<OpenFiscalScope> {
  const executor = options.executor ?? prisma;

  const year = await executor.financialYears.findFirst({
    where: {
      companyId,
      startDate: { lte: postingDate },
      endDate: { gte: postingDate },
    },
    select: {
      id: true,
      name: true,
      isLocked: true,
      isClosed: true,
    },
  });

  if (!year) {
    if (options.requireConfigured) {
      throw AppError.badRequest(
        "No financial year is configured for the posting date",
      );
    }
    return { financialYearId: null, financialPeriodId: null };
  }

  if (year.isClosed) {
    throw AppError.conflict(`Financial year '${year.name}' is closed`);
  }
  if (year.isLocked) {
    throw AppError.conflict(`Financial year '${year.name}' is locked`);
  }

  const period = await executor.financialPeriods.findFirst({
    where: {
      companyId,
      financialYearId: year.id,
      startDate: { lte: postingDate },
      endDate: { gte: postingDate },
    },
    select: { id: true, name: true, isLocked: true },
  });

  if (period?.isLocked) {
    throw AppError.conflict(`Financial period '${period.name}' is locked`);
  }

  return {
    financialYearId: year.id,
    financialPeriodId: period?.id ?? null,
  };
}
