import { prisma } from "../../db/prisma";
import { getCurrentRequestTimezone } from "../context/request-context";
import type { Prisma, PrismaClient } from "../../generated/prisma/client";
import {
  DEFAULT_CODE_CONFIGS,
  formatCode,
  fromPrismaDateFormat,
  getPeriodKey,
  type CodeModule,
  type EffectiveCodeConfig,
} from "./code-format";

export * from "./code-format";

export type DbExecutor = PrismaClient | Prisma.TransactionClient;

/**
 * Loads the effective code configuration for a company + module in parallel.
 */
export async function getEffectiveCodeConfig(
  companyId: string,
  module: CodeModule,
  executor: DbExecutor = prisma,
): Promise<EffectiveCodeConfig> {
  const [config, company] = await Promise.all([
    executor.codeConfigurations.findFirst({
      where: { companyId, module },
    }),
    executor.companies.findUnique({
      where: { id: companyId },
      select: { fiscalYearStart: true, timezone: true },
    }),
  ]);

  const defaults = DEFAULT_CODE_CONFIGS[module];

  return {
    prefix: config?.prefix ?? defaults.prefix,
    suffix: config?.suffix ?? "",
    separator: config?.separator ?? "-",
    dateFormat: config?.dateFormat
      ? fromPrismaDateFormat(config.dateFormat)
      : defaults.dateFormat,
    resetFrequency: config?.resetFrequency ?? defaults.resetFrequency,
    paddingLength: config?.paddingLength ?? defaults.paddingLength,
    startNumber: config?.startNumber ?? 1,
    fiscalYearStart: company?.fiscalYearStart ?? "04-01",
    timezone: company?.timezone ?? getCurrentRequestTimezone(),
  };
}

/**
 * Atomically reserves `count` sequential codes for a company module.
 * Pass `tx` as `executor` inside a DB transaction so failed operations roll back cleanly.
 */
export async function generateBatchCodes(
  companyId: string,
  module: CodeModule,
  count: number,
  opts: {
    date?: Date;
    executor?: DbExecutor;
    config?: EffectiveCodeConfig;
  } = {},
): Promise<string[]> {
  if (count < 1) return [];

  const executor = opts.executor ?? prisma;
  const date = opts.date ?? new Date();
  const effective =
    opts.config ?? (await getEffectiveCodeConfig(companyId, module, executor));
  const timezone = effective.timezone ?? getCurrentRequestTimezone();
  const periodKey = getPeriodKey(
    effective.resetFrequency,
    date,
    effective.fiscalYearStart,
    timezone,
  );

  const seqRow = await executor.codeSequences.upsert({
    where: {
      companyId_module_periodKey: { companyId, module, periodKey },
    },
    create: {
      id: crypto.randomUUID(),
      companyId,
      module,
      periodKey,
      lastNumber: effective.startNumber + count - 1,
    },
    update: {
      lastNumber: { increment: count },
      updatedAt: new Date(),
    },
    select: { lastNumber: true },
  });

  const startNum = seqRow.lastNumber - count + 1;
  const codes: string[] = [];

  for (let num = startNum; num <= seqRow.lastNumber; num++) {
    codes.push(
      formatCode({
        prefix: effective.prefix,
        suffix: effective.suffix,
        separator: effective.separator,
        dateFormat: effective.dateFormat,
        paddingLength: effective.paddingLength,
        number: num,
        fiscalYearStart: effective.fiscalYearStart,
        date,
        timezone,
      }),
    );
  }

  return codes;
}

/**
 * Atomically increments and returns the next formatted code for a company module.
 */
export async function generateNextCode(
  companyId: string,
  module: CodeModule,
  opts: {
    date?: Date;
    executor?: DbExecutor;
    config?: EffectiveCodeConfig;
  } = {},
): Promise<string> {
  const [code] = await generateBatchCodes(companyId, module, 1, opts);
  return code;
}

/**
 * Read-only preview of what the next generated code will look like without incrementing.
 */
export async function previewNextCode(
  companyId: string,
  module: CodeModule,
  opts: { date?: Date; executor?: DbExecutor } = {},
): Promise<string> {
  const executor = opts.executor ?? prisma;
  const date = opts.date ?? new Date();
  const effective = await getEffectiveCodeConfig(companyId, module, executor);
  const timezone = effective.timezone ?? getCurrentRequestTimezone();
  const periodKey = getPeriodKey(
    effective.resetFrequency,
    date,
    effective.fiscalYearStart,
    timezone,
  );

  const seq = await executor.codeSequences.findUnique({
    where: {
      companyId_module_periodKey: { companyId, module, periodKey },
    },
    select: { lastNumber: true },
  });

  return formatCode({
    prefix: effective.prefix,
    suffix: effective.suffix,
    separator: effective.separator,
    dateFormat: effective.dateFormat,
    paddingLength: effective.paddingLength,
    number: seq ? seq.lastNumber + 1 : effective.startNumber,
    fiscalYearStart: effective.fiscalYearStart,
    date,
    timezone,
  });
}
