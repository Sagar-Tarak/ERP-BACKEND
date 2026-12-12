import type { Request, Response } from "express";
import { created, fail, ok } from "../../../shared/http/response";
import * as service from "./taxes.service";
import { optionalPagination } from "../../../shared/db/pagination";

export async function listRates(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const search =
    typeof res.locals.validatedQuery.search === "string"
      ? res.locals.validatedQuery.search.trim()
      : undefined;
  const activeOnly = res.locals.validatedQuery.activeOnly === "true";

  const data = await service.listTaxRates(companyId, {
    search,
    activeOnly,
    pagination: optionalPagination(res.locals.validatedQuery),
  });
  ok(res, data);
}

export async function createRate(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const data = req.body;

  const record = await service.createTaxRate(companyId, data);
  created(res, record);
}

export async function updateRate(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const data = req.body;

  const updated = await service.updateTaxRate(
    companyId,
    String(res.locals.validatedParams?.id),
    data,
  );
  ok(res, updated);
}

export async function removeRate(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const deleted = await service.deleteTaxRate(
    companyId,
    String(res.locals.validatedParams?.id),
  );
  ok(res, deleted);
}

export async function listGroups(_req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const data = await service.listTaxGroups(companyId);
  ok(res, data);
}

export async function createGroup(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const data = req.body;

  const record = await service.createTaxGroup(companyId, data);
  created(res, record);
}

export async function removeGroup(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const deleted = await service.deleteTaxGroup(
    companyId,
    String(res.locals.validatedParams?.id),
  );

  ok(res, deleted);
}
