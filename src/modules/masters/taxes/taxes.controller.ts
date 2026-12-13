import type { Request, Response } from "express";
import { created, ok, paginated } from "../../../shared/http/response";
import * as service from "./taxes.service";

export async function listRates(_req: Request, res: Response) {
  const { rows, meta } = await service.listTaxRates(
    res.locals.companyId,
    res.locals.validatedQuery,
  );
  paginated(res, rows, meta);
}

export async function lookupRates(_req: Request, res: Response) {
  const data = await service.lookupTaxRates(
    res.locals.companyId,
    res.locals.validatedQuery,
  );
  ok(res, data);
}

export async function getRateById(_req: Request, res: Response) {
  const record = await service.getTaxRateById(
    res.locals.companyId,
    res.locals.validatedParams.id,
  );
  ok(res, record);
}

export async function lookupGroups(_req: Request, res: Response) {
  const data = await service.lookupTaxGroups(
    res.locals.companyId,
    res.locals.validatedQuery,
  );
  ok(res, data);
}

export async function getGroupById(_req: Request, res: Response) {
  const record = await service.getTaxGroupById(
    res.locals.companyId,
    res.locals.validatedParams.id,
  );
  ok(res, record);
}

export async function createRate(req: Request, res: Response) {
  const record = await service.createTaxRate(res.locals.companyId, req.body);
  created(res, record);
}

export async function updateRate(req: Request, res: Response) {
  const updated = await service.updateTaxRate(
    res.locals.companyId,
    res.locals.validatedParams.id,
    req.body,
  );
  ok(res, updated);
}

export async function removeRate(_req: Request, res: Response) {
  const deleted = await service.deleteTaxRate(
    res.locals.companyId,
    res.locals.validatedParams.id,
  );
  ok(res, deleted);
}

export async function listGroups(_req: Request, res: Response) {
  const data = await service.listTaxGroups(res.locals.companyId);
  ok(res, data);
}

export async function createGroup(req: Request, res: Response) {
  const record = await service.createTaxGroup(res.locals.companyId, req.body);
  created(res, record);
}

export async function removeGroup(_req: Request, res: Response) {
  const deleted = await service.deleteTaxGroup(
    res.locals.companyId,
    res.locals.validatedParams.id,
  );
  ok(res, deleted);
}
