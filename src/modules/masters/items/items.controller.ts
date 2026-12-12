import type { Request, Response } from "express";
import {
  buildPaginationMeta,
  parsePagination,
} from "../../../shared/db/pagination";
import { created, ok, paginated } from "../../../shared/http/response";
import * as service from "./items.service";

export async function list(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const { page, limit, offset, search, sortOrder } = parsePagination(
    res.locals.validatedQuery,
  );
  const activeOnly = res.locals.validatedQuery.activeOnly === "true";
  const categoryId =
    typeof res.locals.validatedQuery.categoryId === "string"
      ? res.locals.validatedQuery.categoryId.trim()
      : undefined;
  const rawType = res.locals.validatedQuery.type;
  const type =
    rawType === "product" || rawType === "service" || rawType === "asset"
      ? rawType
      : undefined;

  const { rows, total } = await service.listItems(companyId, {
    search,
    activeOnly,
    categoryId,
    type,
    limit,
    offset,
    sortOrder,
  });

  paginated(res, rows, buildPaginationMeta(total, page, limit));
}

export async function getById(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const record = await service.getItemById(
    companyId,
    String(res.locals.validatedParams?.id),
  );
  ok(res, record);
}

export async function create(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const user = res.locals.user;
  const data = req.body;

  const record = await service.createItem(companyId, user.id, data);
  created(res, record);
}

export async function update(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const data = req.body;

  const record = await service.updateItem(
    companyId,
    String(res.locals.validatedParams?.id),
    data,
  );
  ok(res, record);
}

export async function remove(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const record = await service.deleteItem(
    companyId,
    String(res.locals.validatedParams?.id),
  );
  ok(res, record);
}
