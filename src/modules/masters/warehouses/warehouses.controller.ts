import type { Request, Response } from "express";
import {
  buildPaginationMeta,
  parsePagination,
} from "../../../shared/db/pagination";
import { created, ok, paginated } from "../../../shared/http/response";
import { parseBody } from "../../../shared/validation/validate";
import {
  createWarehouseSchema,
  updateWarehouseSchema,
} from "./warehouses.schema";
import * as service from "./warehouses.service";

export async function list(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const { page, limit, offset, search } = parsePagination(req.query);
  const activeOnly = req.query.activeOnly === "true";

  const { rows, total } = await service.listWarehouses(companyId, {
    search,
    activeOnly,
    limit,
    offset,
  });

  paginated(res, rows, buildPaginationMeta(total, page, limit));
}

export async function getById(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const record = await service.getWarehouseById(
    companyId,
    String(req.params.id)
  );
  ok(res, record);
}

export async function create(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const data = parseBody(createWarehouseSchema, req.body, res);
  if (!data) return;

  const record = await service.createWarehouse(companyId, data);
  created(res, record);
}

export async function update(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const data = parseBody(updateWarehouseSchema, req.body, res);
  if (!data) return;

  const record = await service.updateWarehouse(
    companyId,
    String(req.params.id),
    data
  );
  ok(res, record);
}

export async function remove(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const record = await service.deleteWarehouse(
    companyId,
    String(req.params.id)
  );
  ok(res, record);
}
