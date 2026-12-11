import { and, eq, sql } from "drizzle-orm";
import { db } from "../../db";
import {
  codeConfigurations,
  codeSequences,
  companies,
} from "../../db/schema/tenants";

export type DbExecutor = Pick<
  typeof db,
  "select" | "insert" | "update" | "delete"
>;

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
  | "none"
  | "YYYY"
  | "YY"
  | "YYYY-YY"
  | "YYYYMM"
  | "YYMM";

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
  PR: { prefix: "PR", dateFormat: "YYYY-YY", resetFrequency: "yearly", paddingLength: 5 },
  RFQ: { prefix: "RFQ", dateFormat: "YYYY-YY", resetFrequency: "yearly", paddingLength: 5 },
  PO: { prefix: "PO", dateFormat: "YYYY-YY", resetFrequency: "yearly", paddingLength: 5 },
  GRN: { prefix: "GRN", dateFormat: "YYYY-YY", resetFrequency: "yearly", paddingLength: 5 },
  INV: { prefix: "INV", dateFormat: "YYYY-YY", resetFrequency: "yearly", paddingLength: 5 },
  PAY: { prefix: "PAY", dateFormat: "YYYY-YY", resetFrequency: "yearly", paddingLength: 5 },
  RET: { prefix: "RET", dateFormat: "YYYY-YY", resetFrequency: "yearly", paddingLength: 5 },
  ITEM: { prefix: "ITM", dateFormat: "none", resetFrequency: "never", paddingLength: 5 },
  SUPPLIER: { prefix: "SUP", dateFormat: "none", resetFrequency: "never", paddingLength: 5 },
  WAREHOUSE: { prefix: "WH", dateFormat: "none", resetFrequency: "never", paddingLength: 4 },
  DEPARTMENT: { prefix: "DEPT", dateFormat: "none", resetFrequency: "never", paddingLength: 3 },
  COST_CENTER: { prefix: "CC", dateFormat: "none", resetFrequency: "never", paddingLength: 3 },
  ACCOUNT_GROUP: { prefix: "AG", dateFormat: "none", resetFrequency: "never", paddingLength: 3 },
  LEDGER: { prefix: "ACC", dateFormat: "none", resetFrequency: "never", paddingLength: 4 },
  BANK_ACCOUNT: { prefix: "BNK", dateFormat: "none", resetFrequency: "never", paddingLength: 4 },
  JV: { prefix: "JV", dateFormat: "YYYY-YY", resetFrequency: "yearly", paddingLength: 5 },
  PV: { prefix: "PV", dateFormat: "YYYY-YY", resetFrequency: "yearly", paddingLength: 5 },
  PUV: { prefix: "PUV", dateFormat: "YYYY-YY", resetFrequency: "yearly", paddingLength: 5 },
  DN: { prefix: "DN", dateFormat: "YYYY-YY", resetFrequency: "yearly", paddingLength: 5 },
  RV: { prefix: "RV", dateFormat: "YYYY-YY", resetFrequency: "yearly", paddingLength: 5 },
  CV: { prefix: "CV", dateFormat: "YYYY-YY", resetFrequency: "yearly", paddingLength: 5 },
};

function getFiscalYear(date: Date, fiscalYearStart = "04-01"): string {
  const [startMonthStr] = fiscalYearStart.split("-");
  const startMonth = Number(startMonthStr) || 4;
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const fyStartYear = month >= startMonth ? year : year - 1;
  const fyEndShort = String((fyStartYear + 1) % 100).padStart(2, "0");
  return `${fyStartYear}-${fyEndShort}`;
}

export function formatDateToken(
  dateFormat: CodeDateFormat,
  date = new Date(),
  fiscalYearStart = "04-01"
): string {
  const year = date.getFullYear();
  const shortYear = String(year % 100).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");

  switch (dateFormat) {
    case "none":
      return "";
    case "YYYY":
      return String(year);
    case "YY":
      return shortYear;
    case "YYYY-YY":
      return getFiscalYear(date, fiscalYearStart);
    case "YYYYMM":
      return `${year}${month}`;
    case "YYMM":
      return `${shortYear}${month}`;
  }
}

export function getPeriodKey(
  resetFrequency: CodeResetFrequency,
  date = new Date(),
  fiscalYearStart = "04-01"
): string {
  switch (resetFrequency) {
    case "never":
      return "GLOBAL";
    case "yearly":
      return getFiscalYear(date, fiscalYearStart);
    case "monthly": {
      const month = String(date.getMonth() + 1).padStart(2, "0");
      return `${date.getFullYear()}-${month}`;
    }
  }
}

export function formatCode(opts: CodeFormatOptions): string {
  const sep = opts.separator ?? "-";
  const dateToken = formatDateToken(
    opts.dateFormat,
    opts.date ?? new Date(),
    opts.fiscalYearStart
  );
  const seq = String(opts.number).padStart(opts.paddingLength, "0");
  const parts = [opts.prefix, dateToken, seq, opts.suffix ?? ""].filter(
    (p) => p.length > 0
  );
  return parts.join(sep);
}

/**
 * Loads the effective code configuration for a company + module in parallel.
 */
export async function getEffectiveCodeConfig(
  companyId: string,
  module: CodeModule,
  executor: DbExecutor = db
): Promise<EffectiveCodeConfig> {
  const [[config], [company]] = await Promise.all([
    executor
      .select()
      .from(codeConfigurations)
      .where(
        and(
          eq(codeConfigurations.companyId, companyId),
          eq(codeConfigurations.module, module)
        )
      )
      .limit(1),
    executor
      .select({ fiscalYearStart: companies.fiscalYearStart })
      .from(companies)
      .where(eq(companies.id, companyId))
      .limit(1),
  ]);

  const defaults = DEFAULT_CODE_CONFIGS[module];

  return {
    prefix: config?.prefix ?? defaults.prefix,
    suffix: config?.suffix ?? "",
    separator: config?.separator ?? "-",
    dateFormat: config?.dateFormat ?? defaults.dateFormat,
    resetFrequency: config?.resetFrequency ?? defaults.resetFrequency,
    paddingLength: config?.paddingLength ?? defaults.paddingLength,
    startNumber: config?.startNumber ?? 1,
    fiscalYearStart: company?.fiscalYearStart ?? "04-01",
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
  opts: { date?: Date; executor?: DbExecutor; config?: EffectiveCodeConfig } = {}
): Promise<string[]> {
  if (count < 1) return [];

  const executor = opts.executor ?? db;
  const date = opts.date ?? new Date();
  const effective =
    opts.config ?? (await getEffectiveCodeConfig(companyId, module, executor));

  const periodKey = getPeriodKey(
    effective.resetFrequency,
    date,
    effective.fiscalYearStart
  );

  const initialEnd = effective.startNumber + count - 1;

  const [seqRow] = await executor
    .insert(codeSequences)
    .values({
      id: crypto.randomUUID(),
      companyId,
      module,
      periodKey,
      lastNumber: initialEnd,
    })
    .onConflictDoUpdate({
      target: [
        codeSequences.companyId,
        codeSequences.module,
        codeSequences.periodKey,
      ],
      set: {
        lastNumber: sql`${codeSequences.lastNumber} + ${count}`,
        updatedAt: new Date(),
      },
    })
    .returning({ lastNumber: codeSequences.lastNumber });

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
      })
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
  opts: { date?: Date; executor?: DbExecutor; config?: EffectiveCodeConfig } = {}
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
  opts: { date?: Date; executor?: DbExecutor } = {}
): Promise<string> {
  const executor = opts.executor ?? db;
  const date = opts.date ?? new Date();
  const effective = await getEffectiveCodeConfig(companyId, module, executor);
  const periodKey = getPeriodKey(
    effective.resetFrequency,
    date,
    effective.fiscalYearStart
  );

  const [seq] = await executor
    .select({ lastNumber: codeSequences.lastNumber })
    .from(codeSequences)
    .where(
      and(
        eq(codeSequences.companyId, companyId),
        eq(codeSequences.module, module),
        eq(codeSequences.periodKey, periodKey)
      )
    )
    .limit(1);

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
  });
}
