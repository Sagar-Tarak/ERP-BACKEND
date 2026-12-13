import { describe, expect, test } from "bun:test";
import { Prisma } from "../../generated/prisma/client";
import {
  assertVoucherBalanced,
  calculateLineAmounts,
  convertCurrencyExact,
  sumDecimals,
  toDecimal,
} from "./money";

describe("exact Prisma.Decimal money helpers", () => {
  test("preserves exact precision without floating-point drift or rounding", () => {
    const sum = sumDecimals(["0.1", "0.2", "1.0055"]);
    expect(sum).toBeInstanceOf(Prisma.Decimal);
    expect(sum.toString()).toBe("1.3055");

    const invalid = () => toDecimal("not-a-number", "Price");
    expect(invalid).toThrow("Price is not a valid decimal");
  });

  test("calculates exact line amounts with no rounding", () => {
    const result = calculateLineAmounts({
      quantity: "3",
      unitPrice: "100.3333",
      discountPercent: "10",
      taxPercent: "18",
    });
    expect(result.grossAmount.toString()).toBe("300.9999");
    expect(result.discountAmount.toString()).toBe("30.09999");
    expect(result.taxableAmount.toString()).toBe("270.89991");
    expect(result.taxAmount.toString()).toBe("48.7619838");
    expect(result.netAmount.toString()).toBe("319.6618938");
  });

  test("rejects excessive discount and unbalanced vouchers", () => {
    expect(() =>
      calculateLineAmounts({
        quantity: 1,
        unitPrice: 100,
        discountAmount: 101,
      }),
    ).toThrow("Discount amount cannot exceed gross amount");

    expect(() =>
      assertVoucherBalanced([
        { debitAmount: "100.0001", creditAmount: 0 },
        { debitAmount: 0, creditAmount: "100.0000" },
      ]),
    ).toThrow("Voucher is unbalanced");

    const balanced = assertVoucherBalanced([
      { debitAmount: "100.1234", creditAmount: 0 },
      { debitAmount: 0, creditAmount: "100.1234" },
    ]);
    expect(balanced.totalDebit.toString()).toBe("100.1234");
  });

  test("converts currency with exact multiplication", () => {
    expect(convertCurrencyExact("125.5", "83.125").toString()).toBe(
      "10432.1875",
    );
  });
});
