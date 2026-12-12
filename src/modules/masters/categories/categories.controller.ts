import type { Request, Response } from "express";
import { created, ok } from "../../../shared/http/response";
import * as service from "./categories.service";
import { optionalPagination } from "../../../shared/db/pagination";

export async function list(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const search =
    typeof res.locals.validatedQuery.search === "string"
      ? res.locals.validatedQuery.search.trim()
      : undefined;
  const parentId =
    typeof res.locals.validatedQuery.parentId === "string"
      ? res.locals.validatedQuery.parentId.trim()
      : undefined;
  const activeOnly = res.locals.validatedQuery.activeOnly === "true";

  const rows = await service.listCategories(companyId, {
    search,
    activeOnly,
    parentId,
    pagination: optionalPagination(res.locals.validatedQuery),
  });
  ok(res, rows);
}

export async function create(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const data = req.body;

  const record = await service.createCategory(companyId, data);
  created(res, record);
}

export async function update(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const data = req.body;

  const record = await service.updateCategory(
    companyId,
    String(res.locals.validatedParams?.id),
    data,
  );
  ok(res, record);
}

export async function remove(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const record = await service.deleteCategory(
    companyId,
    String(res.locals.validatedParams?.id),
  );
  ok(res, record);
}
