import { describe, expect, test } from "bun:test";
import { splitGstRate } from "./gst-split";

describe("splitGstRate", () => {
  test("splits integer and fractional GST rates with exact Decimal precision", () => {
    expect(splitGstRate("18")).toEqual({
      gstRate: "18.00",
      cgstRate: "9.00",
      sgstRate: "9.00",
      igstRate: "18.00",
    });

    expect(splitGstRate("5")).toEqual({
      gstRate: "5.00",
      cgstRate: "2.50",
      sgstRate: "2.50",
      igstRate: "5.00",
    });

    expect(splitGstRate("0.25")).toEqual({
      gstRate: "0.25",
      cgstRate: "0.13",
      sgstRate: "0.13",
      igstRate: "0.25",
    });
  });
});
