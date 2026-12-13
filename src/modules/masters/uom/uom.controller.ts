import type { Request, Response } from "express";
import { created, fail, ok, paginated } from "../../../shared/http/response";
import * as service from "./uom.service";

export async function list(_req: Request, res: Response) {
  const { rows, meta } = await service.listUoms(
    res.locals.companyId,
    res.locals.validatedQuery,
  );
  paginated(res, rows, meta);
}

export async function lookup(_req: Request, res: Response) {
  const data = await service.lookupUoms(
    res.locals.companyId,
    res.locals.validatedQuery,
  );
  ok(res, data);
}

export async function getById(_req: Request, res: Response) {
  const record = await service.getUomById(
    res.locals.companyId,
    res.locals.validatedParams.id,
  );
  ok(res, record);
}

export async function create(req: Request, res: Response) {
  const record = await service.createUom(res.locals.companyId, req.body);
  created(res, record);
}

export async function update(req: Request, res: Response) {
  const updated = await service.updateUom(
    res.locals.companyId,
    res.locals.validatedParams.id,
    req.body,
  );
  ok(res, updated);
}

export async function remove(_req: Request, res: Response) {
  const updated = await service.deactivateUom(
    res.locals.companyId,
    res.locals.validatedParams.id,
  );
  ok(res, updated);
}

export async function listConversions(_req: Request, res: Response) {
  const data = await service.listUomConversions(res.locals.companyId);
  ok(res, data);
}

export async function upsertConversion(req: Request, res: Response) {
  if (req.body.fromUomId === req.body.toUomId) {
    fail(res, 400, "fromUomId and toUomId must be different");
    return;
  }
  const record = await service.upsertUomConversion(
    res.locals.companyId,
    req.body,
  );
  created(res, record);
}

export async function removeConversion(_req: Request, res: Response) {
  const deleted = await service.deleteUomConversion(
    res.locals.companyId,
    res.locals.validatedParams.id,
  );
  ok(res, deleted);
}
