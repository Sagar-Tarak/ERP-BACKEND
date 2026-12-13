import type { Request, Response } from "express";
import { created, ok, paginated } from "../../../shared/http/response";
import * as service from "./tds-payee-categories.service";
export async function list(_req: Request, res: Response) {
  const { rows, meta } = await service.listTdsPayeeCategories(
    res.locals.companyId,
    res.locals.validatedQuery,
  );
  paginated(res, rows, meta);
}
export async function lookup(_req: Request, res: Response) {
  ok(
    res,
    await service.lookupTdsPayeeCategories(
      res.locals.companyId,
      res.locals.validatedQuery,
    ),
  );
}
export async function getById(_req: Request, res: Response) {
  ok(
    res,
    await service.getTdsPayeeCategory(
      res.locals.companyId,
      res.locals.validatedParams.id,
    ),
  );
}
export async function create(req: Request, res: Response) {
  created(
    res,
    await service.createTdsPayeeCategory(res.locals.companyId, req.body),
  );
}
export async function update(req: Request, res: Response) {
  ok(
    res,
    await service.updateTdsPayeeCategory(
      res.locals.companyId,
      res.locals.validatedParams.id,
      req.body,
    ),
  );
}
export async function remove(_req: Request, res: Response) {
  ok(
    res,
    await service.deleteTdsPayeeCategory(
      res.locals.companyId,
      res.locals.validatedParams.id,
    ),
  );
}
