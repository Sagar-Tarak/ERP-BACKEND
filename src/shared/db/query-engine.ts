import { prisma } from "../../db/prisma";
import { AppError } from "../http/errors";
import { buildPaginationMeta } from "./pagination";
import { serializeRows } from "./serialize";
import type { PaginationMeta } from "../http/response";
import type { DbExecutor } from "../engines/code-generator";

export type QueryColumnType = "string" | "number" | "boolean" | "enum" | "date";
export type QueryColumn = {
  field: string;
  type: QueryColumnType;
  sortable?: boolean;
  searchable?: boolean;
  filterable?: boolean;
  enumValues?: readonly string[];
  filterBuilder?: (value: string) => Record<string, unknown> | undefined;
};
export type QueryConfig = {
  model: string;
  softDelete?: boolean;
  tenantScoped?: boolean;
  defaultSort: { field: string; direction: "asc" | "desc" };
  defaultPageSize?: number;
  maxPageSize?: number;
  columns: readonly QueryColumn[];
  queryAliases?: Record<
    string,
    (value: string) => Record<string, unknown> | undefined
  >;
};

export const activeOnlyAlias = {
  activeOnly: (value: string) =>
    value === "true" ? { isActive: true } : undefined,
};

export function defineQueryConfig<const T extends QueryConfig>(config: T): T {
  return config;
}

const VALUE_PARSERS: Record<
  QueryColumnType,
  (column: QueryColumn, value: string) => string | number | boolean | Date
> = {
  string: (_column, value) => value,
  number: (column, value) => {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) {
      throw AppError.badRequest(`Invalid ${column.field}`);
    }
    return parsed;
  },
  boolean: (column, value) => {
    if (value !== "true" && value !== "false") {
      throw AppError.badRequest(`Invalid ${column.field}`);
    }
    return value === "true";
  },
  enum: (column, value) => {
    if (!column.enumValues?.includes(value)) {
      throw AppError.badRequest(`Invalid ${column.field}`);
    }
    return value;
  },
  date: (column, value) => {
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      throw AppError.badRequest(`Invalid ${column.field}`);
    }
    return parsed;
  },
};

function parseValue(column: QueryColumn, value: string) {
  return VALUE_PARSERS[column.type](column, value);
}

export async function executeQuery<
  T extends Record<string, unknown> = Record<string, unknown>,
>(
  config: QueryConfig,
  companyId: string | undefined,
  rawQuery: Record<string, unknown>,
  options: {
    executor?: DbExecutor;
    baseWhere?: Record<string, unknown>;
    include?: Record<string, unknown>;
  } = {},
): Promise<{ rows: T[]; meta: PaginationMeta }> {
  if (config.tenantScoped !== false && !companyId)
    throw AppError.badRequest("Missing company context");
  const delegate = (options.executor ?? prisma) as unknown as Record<
    string,
    {
      findMany(args: unknown): Promise<T[]>;
      count(args: unknown): Promise<number>;
    }
  >;
  const model = delegate[config.model];
  if (!model) throw new Error(`Unknown Prisma model: ${config.model}`);

  const where: Record<string, unknown> = {
    ...(config.tenantScoped === false ? {} : { companyId }),
    ...(config.softDelete ? { deletedAt: null } : {}),
    ...(options.baseWhere ?? {}),
  };
  const search =
    typeof rawQuery.search === "string" ? rawQuery.search.trim() : "";
  const searchable = config.columns.filter((column) => column.searchable);
  if (search && searchable.length)
    where.OR = searchable.map((column) => ({
      [column.field]: { contains: search, mode: "insensitive" },
    }));

  for (const column of config.columns.filter((item) => item.filterable)) {
    const raw = rawQuery[column.field];
    if (typeof raw === "string" && raw.length) {
      const custom = column.filterBuilder?.(raw);
      if (custom) Object.assign(where, custom);
      else where[column.field] = parseValue(column, raw);
    }
  }
  for (const [alias, builder] of Object.entries(config.queryAliases ?? {})) {
    const raw = rawQuery[alias];
    if (typeof raw === "string") Object.assign(where, builder(raw));
  }

  const sortable = config.columns
    .filter((column) => column.sortable)
    .map((column) => column.field);
  const sortBy =
    typeof rawQuery.sortBy === "string" && sortable.includes(rawQuery.sortBy)
      ? rawQuery.sortBy
      : config.defaultSort.field;
  const sortOrder =
    rawQuery.sortOrder === "desc"
      ? "desc"
      : rawQuery.sortOrder === "asc"
        ? "asc"
        : config.defaultSort.direction;
  const maxPageSize = config.maxPageSize ?? 100;
  const defaultPageSize = Math.min(config.defaultPageSize ?? 20, maxPageSize);
  const pageRaw = rawQuery.page === undefined ? 1 : Number(rawQuery.page);
  const limitRaw =
    rawQuery.limit === undefined ? defaultPageSize : Number(rawQuery.limit);
  if (!Number.isInteger(pageRaw) || pageRaw < 1)
    throw AppError.badRequest("Invalid page");
  if (!Number.isInteger(limitRaw) || limitRaw < 1)
    throw AppError.badRequest("Invalid limit");
  const page = pageRaw;
  const limit = Math.min(limitRaw, maxPageSize);
  const [rows, total] = await Promise.all([
    model.findMany({
      where,
      orderBy: { [sortBy]: sortOrder },
      skip: (page - 1) * limit,
      take: limit,
      ...(options.include ? { include: options.include } : {}),
    }),
    model.count({ where }),
  ]);
  return {
    rows: serializeRows(rows) as unknown as T[],
    meta: buildPaginationMeta(total, page, limit),
  };
}
