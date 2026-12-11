import type { Request } from "express";
import type { PaginationMeta } from "../http/response";

export interface PaginationParams {
  page: number;
  limit: number;
  offset: number;
  search?: string;
  sortOrder: "asc" | "desc";
}

export function parsePagination(
  query: Request["query"],
  defaults: { limit?: number; maxLimit?: number } = {}
): PaginationParams {
  const maxLimit = defaults.maxLimit ?? 100;
  const defaultLimit = defaults.limit ?? 20;

  const rawPage = Number(query.page);
  const rawLimit = Number(query.limit);

  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
  const limit =
    Number.isFinite(rawLimit) && rawLimit >= 1
      ? Math.min(Math.floor(rawLimit), maxLimit)
      : defaultLimit;

  const search =
    typeof query.search === "string" && query.search.trim().length > 0
      ? query.search.trim()
      : undefined;

  const sortOrder = query.sortOrder === "desc" ? "desc" : "asc";

  return {
    page,
    limit,
    offset: (page - 1) * limit,
    search,
    sortOrder,
  };
}

export function buildPaginationMeta(
  total: number,
  page: number,
  limit: number
): PaginationMeta {
  return {
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}
