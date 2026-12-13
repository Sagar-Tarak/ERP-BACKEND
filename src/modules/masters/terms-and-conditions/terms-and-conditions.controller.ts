import type { Request, Response } from "express";
import { created, ok, paginated } from "../../../shared/http/response";
import * as service from "./terms-and-conditions.service";

export async function list(_req: Request, res: Response) {
  const { rows, meta } = await service.listTerms(
    res.locals.companyId,
    res.locals.validatedQuery,
  );
  paginated(res, rows, meta);
}

export async function lookup(_req: Request, res: Response) {
  const rows = await service.lookupTerms(
    res.locals.companyId,
    res.locals.validatedQuery,
  );
  ok(res, rows);
}

export async function getById(_req: Request, res: Response) {
  const record = await service.getTermsById(
    res.locals.companyId,
    res.locals.validatedParams.id,
  );
  ok(res, record);
}

export async function create(req: Request, res: Response) {
  const record = await service.createTerms(res.locals.companyId, req.body);
  created(res, record);
}

export async function update(req: Request, res: Response) {
  const record = await service.updateTerms(
    res.locals.companyId,
    res.locals.validatedParams.id,
    req.body,
  );
  ok(res, record);
}

export async function remove(_req: Request, res: Response) {
  const record = await service.deleteTerms(
    res.locals.companyId,
    res.locals.validatedParams.id,
  );
  ok(res, record);
}
