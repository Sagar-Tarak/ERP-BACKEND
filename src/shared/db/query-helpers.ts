import { ilike, or, type Column, type SQL } from "drizzle-orm";

/**
 * Builds an OR-ed ILIKE search filter across multiple text columns.
 * Returns `undefined` when `search` is empty so it can be safely skipped.
 */
export function buildSearchFilter(
  search: string | undefined,
  ...columns: Column[]
): SQL | undefined {
  if (!search || columns.length === 0) return undefined;
  const pattern = `%${search}%`;
  const conditions = columns.map((col) => ilike(col, pattern));
  return conditions.length === 1 ? conditions[0] : or(...conditions);
}
