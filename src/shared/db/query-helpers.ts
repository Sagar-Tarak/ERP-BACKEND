/**
 * Builds an OR-ed case-insensitive `contains` filter across multiple text fields.
 * Returns `undefined` when `search` is empty so it can be safely skipped.
 */
export function buildSearchFilter(
  search: string | undefined,
  ...fields: string[]
): Record<string, { contains: string; mode: "insensitive" }>[] | undefined {
  if (!search || fields.length === 0) return undefined;
  return fields.map((field) => ({
    [field]: { contains: search, mode: "insensitive" as const },
  }));
}
