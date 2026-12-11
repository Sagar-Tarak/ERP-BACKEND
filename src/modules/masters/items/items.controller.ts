import type { Request, Response } from "express";
import {
  buildPaginationMeta,
  parsePagination,
} from "../../../shared/db/pagination";
import { created, ok, paginated } from "../../../shared/http/response";
import { parseBody } from "../../../shared/validation/validate";
import { createItemSchema, updateItemSchema } from "./items.schema";
import * as service from "./items.service";

export async function list(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const { page, limit, offset, search } = parsePagination(req.query);
  const activeOnly = req.query.activeOnly === "true";
  const categoryId =
    typeof req.query.categoryId === "string"
      ? req.query.categoryId.trim()
      : undefined;
  const rawType = req.query.type;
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
  });

  paginated(res, rows, buildPaginationMeta(total, page, limit));
}

export async function getById(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const record = await service.getItemById(companyId, String(req.params.id));
  ok(res, record);
}

export async function create(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const user = res.locals.user as { id: string };
  const data = parseBody(createItemSchema, req.body, res);
  if (!data) return;

  const record = await service.createItem(companyId, user.id, data);
  created(res, record);
}

export async function update(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const data = parseBody(updateItemSchema, req.body, res);
  if (!data) return;

  const record = await service.updateItem(
    companyId,
    String(req.params.id),
    data
  );
  ok(res, record);
}

export async function remove(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const record = await service.deleteItem(companyId, String(req.params.id));
  ok(res, record);
}
