import { Prisma } from "../../generated/prisma/client";
import { AppError } from "../http/errors";

export type DecimalInput = Prisma.Decimal | string | number;

export const ZERO = new Prisma.Decimal(0);

/** Converts a number, string, or Decimal into an exact Prisma.Decimal without rounding. */
export function toDecimal(
  value: DecimalInput,
  label = "Amount",
): Prisma.Decimal {
  try {
    const decimal = new Prisma.Decimal(value);
    if (!decimal.isFinite()) {
      throw AppError.badRequest(`${label} must be a finite number`);
    }
    return decimal;
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw AppError.badRequest(`${label} is not a valid decimal`);
  }
}

export function sumDecimals(values: readonly DecimalInput[]): Prisma.Decimal {
  let total = ZERO;
  for (const value of values) {
    total = total.plus(toDecimal(value));
  }
  return total;
}

export function assertPositiveDecimal(
  value: DecimalInput,
  label: string,
): Prisma.Decimal {
  const decimal = toDecimal(value, label);
  if (decimal.lte(0)) {
    throw AppError.badRequest(`${label} must be greater than zero`);
  }
  return decimal;
}

export function assertNonNegativeDecimal(
  value: DecimalInput,
  label: string,
): Prisma.Decimal {
  const decimal = toDecimal(value, label);
  if (decimal.lt(0)) {
    throw AppError.badRequest(`${label} cannot be negative`);
  }
  return decimal;
}

export interface LineAmountInput {
  quantity: DecimalInput;
  unitPrice: DecimalInput;
  discountPercent?: DecimalInput;
  discountAmount?: DecimalInput;
  taxPercent?: DecimalInput;
  taxAmount?: DecimalInput;
}

export interface LineAmountResult {
  grossAmount: Prisma.Decimal;
  discountAmount: Prisma.Decimal;
  taxableAmount: Prisma.Decimal;
  taxAmount: Prisma.Decimal;
  netAmount: Prisma.Decimal;
}

/**
 * Computes exact line-item amounts using Prisma.Decimal with zero rounding.
 */
export function calculateLineAmounts(input: LineAmountInput): LineAmountResult {
  const quantity = assertPositiveDecimal(input.quantity, "Quantity");
  const unitPrice = assertNonNegativeDecimal(input.unitPrice, "Unit price");
  const grossAmount = quantity.mul(unitPrice);

  let discountAmount = ZERO;
  if (input.discountAmount !== undefined) {
    discountAmount = assertNonNegativeDecimal(
      input.discountAmount,
      "Discount amount",
    );
  } else if (input.discountPercent !== undefined) {
    const pct = assertNonNegativeDecimal(
      input.discountPercent,
      "Discount percent",
    );
    if (pct.gt(100)) {
      throw AppError.badRequest("Discount percent cannot exceed 100");
    }
    discountAmount = grossAmount.mul(pct).div(100);
  }

  const taxableAmount = grossAmount.minus(discountAmount);
  if (taxableAmount.lt(0)) {
    throw AppError.badRequest("Discount amount cannot exceed gross amount");
  }

  let taxAmount = ZERO;
  if (input.taxAmount !== undefined) {
    taxAmount = assertNonNegativeDecimal(input.taxAmount, "Tax amount");
  } else if (input.taxPercent !== undefined) {
    const pct = assertNonNegativeDecimal(input.taxPercent, "Tax percent");
    taxAmount = taxableAmount.mul(pct).div(100);
  }

  const netAmount = taxableAmount.plus(taxAmount);

  return {
    grossAmount,
    discountAmount,
    taxableAmount,
    taxAmount,
    netAmount,
  };
}

/** Converts a foreign-currency amount to base currency using exact multiplication. */
export function convertCurrencyExact(
  amount: DecimalInput,
  exchangeRate: DecimalInput,
): Prisma.Decimal {
  return toDecimal(amount, "Amount").mul(
    assertPositiveDecimal(exchangeRate, "Exchange rate"),
  );
}

/** Ensures double-entry voucher lines balance with exact Prisma.Decimal equality. */
export function assertVoucherBalanced(
  entries: ReadonlyArray<{
    debitAmount?: DecimalInput | null;
    creditAmount?: DecimalInput | null;
  }>,
): { totalDebit: Prisma.Decimal; totalCredit: Prisma.Decimal } {
  if (entries.length < 2) {
    throw AppError.badRequest(
      "Voucher must have at least two entries to balance",
    );
  }

  let totalDebit = ZERO;
  let totalCredit = ZERO;

  for (const entry of entries) {
    const debit = assertNonNegativeDecimal(
      entry.debitAmount ?? 0,
      "Debit amount",
    );
    const credit = assertNonNegativeDecimal(
      entry.creditAmount ?? 0,
      "Credit amount",
    );
    if (debit.gt(0) && credit.gt(0)) {
      throw AppError.badRequest(
        "A voucher entry cannot have both debit and credit amounts",
      );
    }
    totalDebit = totalDebit.plus(debit);
    totalCredit = totalCredit.plus(credit);
  }

  if (totalDebit.lte(0)) {
    throw AppError.badRequest("Voucher total must be greater than zero");
  }
  if (!totalDebit.equals(totalCredit)) {
    throw AppError.badRequest(
      `Voucher is unbalanced: debit (${totalDebit.toString()}) != credit (${totalCredit.toString()})`,
    );
  }

  return { totalDebit, totalCredit };
}
