import type { Request, Response } from "express";
import { created, ok, paginated } from "../../../shared/http/response";
import * as service from "./currencies.service";
export async function list(_req: Request, res: Response) {
  const { rows, meta } = await service.listCurrencies(
    res.locals.companyId,
    res.locals.validatedQuery,
  );
  paginated(res, rows, meta);
}
export async function lookup(_req: Request, res: Response) {
  ok(
    res,
    await service.lookupCurrencies(
      res.locals.companyId,
      res.locals.validatedQuery,
    ),
  );
}
export async function getById(_req: Request, res: Response) {
  ok(
    res,
    await service.getCurrency(
      res.locals.companyId,
      res.locals.validatedParams.id,
    ),
  );
}
export async function create(req: Request, res: Response) {
  created(res, await service.createCurrency(res.locals.companyId, req.body));
}
export async function update(req: Request, res: Response) {
  ok(
    res,
    await service.updateCurrency(
      res.locals.companyId,
      res.locals.validatedParams.id,
      req.body,
    ),
  );
}
export async function remove(_req: Request, res: Response) {
  ok(
    res,
    await service.deleteCurrency(
      res.locals.companyId,
      res.locals.validatedParams.id,
    ),
  );
}
