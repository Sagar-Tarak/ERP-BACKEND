import type { Request, Response } from "express";
import { parseBody } from "../../../shared/validation/validate";
import { created, fail, ok } from "../../../shared/http/response";
import {
  taxGroupSchema,
  taxRateSchema,
  updateTaxRateSchema,
} from "./taxes.schema";
import * as service from "./taxes.service";

export async function listRates(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const search = typeof req.query.search === "string" ? req.query.search.trim() : undefined;
  const activeOnly = req.query.activeOnly === "true";

  const data = await service.listTaxRates(companyId, { search, activeOnly });
  ok(res, data);
}

export async function createRate(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const data = parseBody(taxRateSchema, req.body, res);
  if (!data) return;

  const record = await service.createTaxRate(companyId, data);
  created(res, record);
}

export async function updateRate(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const data = parseBody(updateTaxRateSchema, req.body, res);
  if (!data) return;

  const updated = await service.updateTaxRate(
    companyId,
    String(req.params.id),
    data
  );
  ok(res, updated);
}

export async function removeRate(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const deleted = await service.deleteTaxRate(companyId, String(req.params.id));
  ok(res, deleted);
}

export async function listGroups(_req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const data = await service.listTaxGroups(companyId);
  ok(res, data);
}

export async function createGroup(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const data = parseBody(taxGroupSchema, req.body, res);
  if (!data) return;

  const record = await service.createTaxGroup(companyId, data);
  created(res, record);
}

export async function removeGroup(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const deleted = await service.deleteTaxGroup(companyId, String(req.params.id));
  if (!deleted) {
    fail(res, 404, "Tax group not found");
    return;
  }

  ok(res, deleted);
}
