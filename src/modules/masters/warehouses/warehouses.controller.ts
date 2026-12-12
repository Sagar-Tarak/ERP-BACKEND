import type { Request, Response } from "express";
import {
  buildPaginationMeta,
  parsePagination,
} from "../../../shared/db/pagination";
import { created, ok, paginated } from "../../../shared/http/response";
import * as service from "./warehouses.service";

export async function list(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const { page, limit, offset, search, sortOrder } = parsePagination(
    res.locals.validatedQuery,
  );
  const activeOnly = res.locals.validatedQuery.activeOnly === "true";

  const { rows, total } = await service.listWarehouses(companyId, {
    search,
    activeOnly,
    limit,
    offset,
    sortOrder,
  });

  paginated(res, rows, buildPaginationMeta(total, page, limit));
}

export async function getById(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const record = await service.getWarehouseById(
    companyId,
    String(res.locals.validatedParams?.id),
  );
  ok(res, record);
}

export async function create(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const data = req.body;

  const record = await service.createWarehouse(companyId, data);
  created(res, record);
}

export async function update(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const data = req.body;

  const record = await service.updateWarehouse(
    companyId,
    String(res.locals.validatedParams?.id),
    data,
  );
  ok(res, record);
}

export async function remove(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const record = await service.deleteWarehouse(
    companyId,
    String(res.locals.validatedParams?.id),
  );
  ok(res, record);
}
