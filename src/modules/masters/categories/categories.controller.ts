import type { Request, Response } from "express";
import { created, ok } from "../../../shared/http/response";
import * as service from "./categories.service";

export async function list(_req: Request, res: Response) {
  const rows = await service.listCategories(
    res.locals.companyId,
    res.locals.validatedQuery,
  );
  ok(res, rows);
}

export async function lookup(_req: Request, res: Response) {
  const rows = await service.lookupCategories(
    res.locals.companyId,
    res.locals.validatedQuery,
  );
  ok(res, rows);
}

export async function getById(_req: Request, res: Response) {
  const record = await service.getCategoryById(
    res.locals.companyId,
    res.locals.validatedParams.id,
  );
  ok(res, record);
}

export async function create(req: Request, res: Response) {
  const record = await service.createCategory(res.locals.companyId, req.body);
  created(res, record);
}

export async function update(req: Request, res: Response) {
  const record = await service.updateCategory(
    res.locals.companyId,
    res.locals.validatedParams.id,
    req.body,
  );
  ok(res, record);
}

export async function remove(_req: Request, res: Response) {
  const record = await service.deleteCategory(
    res.locals.companyId,
    res.locals.validatedParams.id,
  );
  ok(res, record);
}
