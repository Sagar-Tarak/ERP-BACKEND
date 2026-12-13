import { Prisma } from "../../../generated/prisma/client";
import {
  assertNonNegativeDecimal,
  assertPositiveDecimal,
  sumDecimals,
  ZERO,
} from "../../../shared/utils/money";
import type { PrItemInput } from "./purchase-requests.schema";

export interface CalculatedPrItem extends PrItemInput {
  quantityDecimal: Prisma.Decimal;
  unitPriceDecimal: Prisma.Decimal | null;
  lineTotalDecimal: Prisma.Decimal | null;
  sortOrder: number;
}

export function calculatePrTotals(items: PrItemInput[]) {
  const calculatedItems: CalculatedPrItem[] = items.map((item, index) => {
    const quantityDecimal = assertPositiveDecimal(item.quantity, "Quantity");
    const unitPriceDecimal =
      item.estimatedUnitPrice !== undefined && item.estimatedUnitPrice !== null
        ? assertNonNegativeDecimal(
            item.estimatedUnitPrice,
            "Estimated unit price",
          )
        : null;
    const lineTotalDecimal = unitPriceDecimal
      ? quantityDecimal.mul(unitPriceDecimal)
      : null;

    return {
      ...item,
      quantityDecimal,
      unitPriceDecimal,
      lineTotalDecimal,
      sortOrder: index,
    };
  });

  const lineTotals = calculatedItems
    .map((item) => item.lineTotalDecimal)
    .filter((total): total is Prisma.Decimal => total !== null);

  const estimatedAmount =
    lineTotals.length > 0 ? sumDecimals(lineTotals) : ZERO;

  return { items: calculatedItems, estimatedAmount };
}
