import type { Request, Response } from "express";
import { created, ok } from "../../../shared/http/response";
import { parseBody } from "../../../shared/validation/validate";
import {
  createCategorySchema,
  updateCategorySchema,
} from "./categories.schema";
import * as service from "./categories.service";

export async function list(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const search = typeof req.query.search === "string" ? req.query.search.trim() : undefined;
  const parentId = typeof req.query.parentId === "string" ? req.query.parentId.trim() : undefined;
  const activeOnly = req.query.activeOnly === "true";

  const rows = await service.listCategories(companyId, {
    search,
    activeOnly,
    parentId,
  });
  ok(res, rows);
}

export async function create(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const data = parseBody(createCategorySchema, req.body, res);
  if (!data) return;

  const record = await service.createCategory(companyId, data);
  created(res, record);
}

export async function update(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const data = parseBody(updateCategorySchema, req.body, res);
  if (!data) return;

  const record = await service.updateCategory(
    companyId,
    String(req.params.id),
    data
  );
  ok(res, record);
}

export async function remove(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const record = await service.deleteCategory(
    companyId,
    String(req.params.id)
  );
  ok(res, record);
}
