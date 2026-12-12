import { Prisma } from "../../generated/prisma/client";

type SerializedValue<T> = T extends Prisma.Decimal
  ? string
  : T extends Prisma.Decimal | null
    ? string | null
    : T;

export type SerializedRow<T extends Record<string, unknown>> = {
  [K in keyof T]: SerializedValue<T[K]>;
};

/** Converts Prisma Decimal fields to strings so JSON responses stay consistent. */
export function serializeRow<T extends Record<string, unknown>>(
  row: T,
): SerializedRow<T> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row)) {
    out[key] = Prisma.Decimal.isDecimal(value) ? value.toString() : value;
  }
  return out as SerializedRow<T>;
}

export function serializeRows<T extends Record<string, unknown>>(
  rows: T[],
): SerializedRow<T>[] {
  return rows.map(serializeRow);
}
