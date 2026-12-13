import { Prisma } from "../../generated/prisma/client";
import { toDecimal } from "../../shared/utils/money";

const TWO = new Prisma.Decimal(2);

/** Splits a GST percentage into equal CGST/SGST halves and full IGST using exact Decimal math. */
export function splitGstRate(gstRate: string | number | Prisma.Decimal) {
  const igstRate = toDecimal(gstRate);
  const half = igstRate.div(TWO);
  return {
    gstRate: igstRate.toFixed(2),
    cgstRate: half.toFixed(2),
    sgstRate: half.toFixed(2),
    igstRate: igstRate.toFixed(2),
  };
}
