import type { Response } from "express";

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export function ok<T>(res: Response, data: T, status = 200) {
  res.status(status).json({ success: true, data });
}

export function created<T>(res: Response, data: T) {
  ok(res, data, 201);
}

export function paginated<T>(res: Response, data: T[], meta: PaginationMeta) {
  res.json({ success: true, data, meta });
}

export function fail(
  res: Response,
  status: number,
  error: string,
  details?: unknown,
  data?: Record<string, unknown>,
) {
  res.status(status).json({
    success: false,
    error,
    ...(details !== undefined && { details }),
    ...(data !== undefined && { data }),
  });
}
