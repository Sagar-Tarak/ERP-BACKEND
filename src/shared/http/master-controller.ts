import type { Request, Response } from "express";
import { created, ok, paginated, type PaginationMeta } from "./response";

export interface MasterServiceHandlers<
  TCreate = unknown,
  TUpdate = unknown,
  TListRow = unknown,
  TRecord = unknown,
> {
  list: (
    companyId: string,
    query: Record<string, unknown>,
  ) => Promise<{ rows: TListRow[]; meta: PaginationMeta }>;
  lookup: (
    companyId: string,
    query: Record<string, unknown>,
  ) => Promise<unknown>;
  get: (companyId: string, id: string) => Promise<TRecord>;
  create: (
    companyId: string,
    data: TCreate,
    userId: string,
  ) => Promise<unknown>;
  update: (companyId: string, id: string, data: TUpdate) => Promise<unknown>;
  remove: (companyId: string, id: string) => Promise<unknown>;
}

/**
 * Standard Express handlers for master CRUD endpoints.
 * Ensures every master list endpoint returns the paginated envelope `{ rows, meta }`.
 */
export function createMasterController<
  TCreate = never,
  TUpdate = never,
  TListRow = unknown,
  TRecord = unknown,
>(service: MasterServiceHandlers<TCreate, TUpdate, TListRow, TRecord>) {
  return {
    async list(_req: Request, res: Response) {
      const { rows, meta } = await service.list(
        res.locals.companyId,
        res.locals.validatedQuery,
      );
      paginated(res, rows, meta);
    },
    async lookup(_req: Request, res: Response) {
      ok(
        res,
        await service.lookup(res.locals.companyId, res.locals.validatedQuery),
      );
    },
    async getById(_req: Request, res: Response) {
      ok(
        res,
        await service.get(res.locals.companyId, res.locals.validatedParams.id),
      );
    },
    async create(req: Request, res: Response) {
      created(
        res,
        await service.create(
          res.locals.companyId,
          req.body as TCreate,
          res.locals.user?.id ?? "",
        ),
      );
    },
    async update(req: Request, res: Response) {
      ok(
        res,
        await service.update(
          res.locals.companyId,
          res.locals.validatedParams.id,
          req.body as TUpdate,
        ),
      );
    },
    async remove(_req: Request, res: Response) {
      ok(
        res,
        await service.remove(
          res.locals.companyId,
          res.locals.validatedParams.id,
        ),
      );
    },
  };
}
