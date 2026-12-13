import { describe, expect, test } from "bun:test";
import { calculatePrTotals } from "./purchase-requests.calculator";
import {
  getPrCapabilities,
  prLifecycle,
  submissionStatus,
} from "./purchase-requests.lifecycle";

describe("purchase request lifecycle", () => {
  test("submission respects approval policy", () => {
    expect(submissionStatus(true)).toBe("submitted");
    expect(submissionStatus(false)).toBe("approved");
  });
  test("enforces legal transitions and blocks invalid ones", () => {
    expect(() => prLifecycle.assert("SUBMIT", "draft")).not.toThrow();
    expect(() => prLifecycle.assert("APPROVE", "submitted")).not.toThrow();
    expect(() => prLifecycle.assert("APPROVE", "draft")).toThrow();
    expect(() => prLifecycle.assert("EDIT", "approved")).toThrow();
    expect(() => prLifecycle.assert("CANCEL", "converted")).toThrow();
  });

  test("combines status rules with permissions in capabilities", () => {
    const readOnly = getPrCapabilities("submitted", ["pr:read"]);
    expect(readOnly.approve.allowed).toBe(false);
    expect(readOnly.approve.blockers[0]?.kind).toBe("PERMISSION");

    const approver = getPrCapabilities("submitted", ["pr:read", "pr:approve"]);
    expect(approver.approve.allowed).toBe(true);
    expect(approver.reject.allowed).toBe(true);
    expect(approver.edit.allowed).toBe(false);
    const sanctionRequired = getPrCapabilities(
      "draft",
      ["pr:read", "pr:update"],
      true,
    );
    expect(sanctionRequired.submit.allowed).toBe(false);
    expect(sanctionRequired.submit.blockers[0]?.reason).toContain("sanction");
  });
});

describe("purchase request calculator", () => {
  test("computes exact Decimal line totals and estimated amount", () => {
    const result = calculatePrTotals([
      {
        description: "Steel Rod 12mm",
        quantity: "3",
        estimatedUnitPrice: "125.50",
      },
      {
        description: "Cement Bag",
        quantity: "10",
        estimatedUnitPrice: "400",
      },
    ]);

    expect(result.items[0]?.lineTotalDecimal?.toString()).toBe("376.5");
    expect(result.items[1]?.lineTotalDecimal?.toString()).toBe("4000");
    expect(result.estimatedAmount.toString()).toBe("4376.5");
  });
});
