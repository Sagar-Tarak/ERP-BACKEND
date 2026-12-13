import { getCurrentRequestTimezone } from "../context/request-context";
import { getBusinessDateParts } from "../utils/document-date";
import type { code_date_format } from "../../generated/prisma/client";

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
  | "BRANCH"
  | "TERMS"
  | "REASON"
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
  fiscalYearStart?: string;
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
  BRANCH: {
    prefix: "BR",
    dateFormat: "none",
    resetFrequency: "never",
    paddingLength: 3,
  },
  TERMS: {
    prefix: "TC",
    dateFormat: "none",
    resetFrequency: "never",
    paddingLength: 3,
  },
  REASON: {
    prefix: "RSN",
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
  const startMonth = Number(fiscalYearStart.split("-")[0]) || 4;
  const { year, month } = getBusinessDateParts(date, timezone);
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
      const { year, month } = getBusinessDateParts(date, timezone);
      return `${year}-${String(month).padStart(2, "0")}`;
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
  return [opts.prefix, dateToken, seq, opts.suffix ?? ""]
    .filter((p) => p.length > 0)
    .join(sep);
}

export function fromPrismaDateFormat(fmt: code_date_format): CodeDateFormat {
  return fmt === "YYYY_YY" ? "YYYY-YY" : fmt;
}

export function toPrismaDateFormat(fmt: CodeDateFormat): code_date_format {
  return fmt === "YYYY-YY" ? "YYYY_YY" : fmt;
}
