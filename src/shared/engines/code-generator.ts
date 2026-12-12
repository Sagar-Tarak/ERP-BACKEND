import { prisma } from "../../db/prisma";
import { getBusinessDateParts } from "../utils/document-date";
import { getCurrentRequestTimezone } from "../context/request-context";
import type {
  code_date_format,
  Prisma,
  PrismaClient,
} from "../../generated/prisma/client";

export type DbExecutor = PrismaClient | Prisma.TransactionClient;

export type CodeModule =
  | "PR"
  | "RFQ"
  | "PO"
  | "GRN"
  | "INV"
  | "PAY"
  | "RET"
  | "ITEM"
  | "SUPPLIER"
  | "WAREHOUSE"
  | "DEPARTMENT"
  | "COST_CENTER"
  | "ACCOUNT_GROUP"
  | "LEDGER"
  | "BANK_ACCOUNT"
  | "JV"
  | "PV"
  | "PUV"
  | "DN"
  | "RV"
  | "CV";

export type CodeDateFormat =
  "none" | "YYYY" | "YY" | "YYYY-YY" | "YYYYMM" | "YYMM";

export type CodeResetFrequency = "never" | "yearly" | "monthly";

export interface CodeFormatOptions {
  prefix: string;
  suffix?: string;
  separator?: string;
  dateFormat: CodeDateFormat;
  paddingLength: number;
  number: number;
  fiscalYearStart?: string; // MM-DD, default '04-01'
  date?: Date;
  timezone?: string;
}

export interface EffectiveCodeConfig {
  prefix: string;
  suffix: string;
  separator: string;
  dateFormat: CodeDateFormat;
  resetFrequency: CodeResetFrequency;
  paddingLength: number;
  startNumber: number;
  fiscalYearStart: string;
  timezone?: string;
}

export const DEFAULT_CODE_CONFIGS: Record<
  CodeModule,
  {
    prefix: string;
    dateFormat: CodeDateFormat;
    resetFrequency: CodeResetFrequency;
    paddingLength: number;
  }
> = {
  PR: {
    prefix: "PR",
    dateFormat: "YYYY-YY",
    resetFrequency: "yearly",
    paddingLength: 5,
  },
  RFQ: {
    prefix: "RFQ",
    dateFormat: "YYYY-YY",
    resetFrequency: "yearly",
    paddingLength: 5,
  },
  PO: {
    prefix: "PO",
    dateFormat: "YYYY-YY",
    resetFrequency: "yearly",
    paddingLength: 5,
  },
  GRN: {
    prefix: "GRN",
    dateFormat: "YYYY-YY",
    resetFrequency: "yearly",
    paddingLength: 5,
  },
  INV: {
    prefix: "INV",
    dateFormat: "YYYY-YY",
    resetFrequency: "yearly",
    paddingLength: 5,
  },
  PAY: {
    prefix: "PAY",
    dateFormat: "YYYY-YY",
    resetFrequency: "yearly",
    paddingLength: 5,
  },
  RET: {
    prefix: "RET",
    dateFormat: "YYYY-YY",
    resetFrequency: "yearly",
    paddingLength: 5,
  },
  ITEM: {
    prefix: "ITM",
    dateFormat: "none",
    resetFrequency: "never",
    paddingLength: 5,
  },
  SUPPLIER: {
    prefix: "SUP",
    dateFormat: "none",
    resetFrequency: "never",
    paddingLength: 5,
  },
  WAREHOUSE: {
    prefix: "WH",
    dateFormat: "none",
    resetFrequency: "never",
    paddingLength: 4,
  },
  DEPARTMENT: {
    prefix: "DEPT",
    dateFormat: "none",
    resetFrequency: "never",
    paddingLength: 3,
  },
  COST_CENTER: {
    prefix: "CC",
    dateFormat: "none",
    resetFrequency: "never",
    paddingLength: 3,
  },
  ACCOUNT_GROUP: {
    prefix: "AG",
    dateFormat: "none",
    resetFrequency: "never",
    paddingLength: 3,
  },
  LEDGER: {
    prefix: "ACC",
    dateFormat: "none",
    resetFrequency: "never",
    paddingLength: 4,
  },
  BANK_ACCOUNT: {
    prefix: "BNK",
    dateFormat: "none",
    resetFrequency: "never",
    paddingLength: 4,
  },
  JV: {
    prefix: "JV",
    dateFormat: "YYYY-YY",
    resetFrequency: "yearly",
    paddingLength: 5,
  },
  PV: {
    prefix: "PV",
    dateFormat: "YYYY-YY",
    resetFrequency: "yearly",
    paddingLength: 5,
  },
  PUV: {
    prefix: "PUV",
    dateFormat: "YYYY-YY",
    resetFrequency: "yearly",
    paddingLength: 5,
  },
  DN: {
    prefix: "DN",
    dateFormat: "YYYY-YY",
    resetFrequency: "yearly",
    paddingLength: 5,
  },
  RV: {
    prefix: "RV",
    dateFormat: "YYYY-YY",
    resetFrequency: "yearly",
    paddingLength: 5,
  },
  CV: {
    prefix: "CV",
    dateFormat: "YYYY-YY",
    resetFrequency: "yearly",
    paddingLength: 5,
  },
};

function getFiscalYear(
  date: Date,
  fiscalYearStart = "04-01",
  timezone = getCurrentRequestTimezone(),
): string {
  const [startMonthStr] = fiscalYearStart.split("-");
  const startMonth = Number(startMonthStr) || 4;
  const parts = getBusinessDateParts(date, timezone);
  const year = parts.year;
  const month = parts.month;
  const fyStartYear = month >= startMonth ? year : year - 1;
  const fyEndShort = String((fyStartYear + 1) % 100).padStart(2, "0");
  return `${fyStartYear}-${fyEndShort}`;
}

export function formatDateToken(
  dateFormat: CodeDateFormat,
  date = new Date(),
  fiscalYearStart = "04-01",
  timezone = getCurrentRequestTimezone(),
): string {
  const { year, month: monthNumber } = getBusinessDateParts(date, timezone);
  const shortYear = String(year % 100).padStart(2, "0");
  const month = String(monthNumber).padStart(2, "0");

  switch (dateFormat) {
    case "none":
      return "";
    case "YYYY":
      return String(year);
    case "YY":
      return shortYear;
    case "YYYY-YY":
      return getFiscalYear(date, fiscalYearStart, timezone);
    case "YYYYMM":
      return `${year}${month}`;
    case "YYMM":
      return `${shortYear}${month}`;
  }
}

export function getPeriodKey(
  resetFrequency: CodeResetFrequency,
  date = new Date(),
  fiscalYearStart = "04-01",
  timezone = getCurrentRequestTimezone(),
): string {
  switch (resetFrequency) {
    case "never":
      return "GLOBAL";
    case "yearly":
      return getFiscalYear(date, fiscalYearStart, timezone);
    case "monthly": {
      const { year, month: monthNumber } = getBusinessDateParts(date, timezone);
      return `${year}-${String(monthNumber).padStart(2, "0")}`;
    }
  }
}

export function formatCode(opts: CodeFormatOptions): string {
  const sep = opts.separator ?? "-";
  const dateToken = formatDateToken(
    opts.dateFormat,
    opts.date ?? new Date(),
    opts.fiscalYearStart,
    opts.timezone ?? getCurrentRequestTimezone(),
  );
  const seq = String(opts.number).padStart(opts.paddingLength, "0");
  const parts = [opts.prefix, dateToken, seq, opts.suffix ?? ""].filter(
    (p) => p.length > 0,
  );
  return parts.join(sep);
}

/**
 * Loads the effective code configuration for a company + module in parallel.
 */
export function fromPrismaDateFormat(fmt: code_date_format): CodeDateFormat {
  return fmt === "YYYY_YY" ? "YYYY-YY" : fmt;
}

export function toPrismaDateFormat(fmt: CodeDateFormat): code_date_format {
  return fmt === "YYYY-YY" ? "YYYY_YY" : fmt;
}

export async function getEffectiveCodeConfig(
  companyId: string,
  module: CodeModule,
  executor: DbExecutor = prisma,
): Promise<EffectiveCodeConfig> {
  const [config, company] = await Promise.all([
    executor.codeConfigurations.findFirst({
      where: { companyId: companyId, module },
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

  const periodKey = getPeriodKey(
    effective.resetFrequency,
    date,
    effective.fiscalYearStart,
    effective.timezone ?? getCurrentRequestTimezone(),
  );

  const initialEnd = effective.startNumber + count - 1;

  const seqRow = await executor.codeSequences.upsert({
    where: {
      companyId_module_periodKey: {
        companyId: companyId,
        module,
        periodKey: periodKey,
      },
    },
    create: {
      id: crypto.randomUUID(),
      companyId: companyId,
      module,
      periodKey: periodKey,
      lastNumber: initialEnd,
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
        timezone: effective.timezone ?? getCurrentRequestTimezone(),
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
  const periodKey = getPeriodKey(
    effective.resetFrequency,
    date,
    effective.fiscalYearStart,
    effective.timezone ?? getCurrentRequestTimezone(),
  );

  const seq = await executor.codeSequences.findUnique({
    where: {
      companyId_module_periodKey: {
        companyId: companyId,
        module,
        periodKey: periodKey,
      },
    },
    select: { lastNumber: true },
  });

  const nextNumber = seq ? seq.lastNumber + 1 : effective.startNumber;

  return formatCode({
    prefix: effective.prefix,
    suffix: effective.suffix,
    separator: effective.separator,
    dateFormat: effective.dateFormat,
    paddingLength: effective.paddingLength,
    number: nextNumber,
    fiscalYearStart: effective.fiscalYearStart,
    date,
    timezone: effective.timezone ?? getCurrentRequestTimezone(),
  });
}
