import type { Request, Response } from "express";
import { parseBody } from "../../../shared/validation/validate";
import { created, fail, ok } from "../../../shared/http/response";
import {
  createConversionSchema,
  createUomSchema,
  updateUomSchema,
} from "./uom.schema";
import * as service from "./uom.service";

export async function list(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const search = typeof req.query.search === "string" ? req.query.search.trim() : undefined;
  const activeOnly = req.query.activeOnly === "true";

  const data = await service.listUoms(companyId, { search, activeOnly });
  ok(res, data);
}

export async function create(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const data = parseBody(createUomSchema, req.body, res);
  if (!data) return;

  const record = await service.createUom(companyId, data);
  created(res, record);
}

export async function update(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const data = parseBody(updateUomSchema, req.body, res);
  if (!data) return;

  const updated = await service.updateUom(companyId, String(req.params.id), data);
  ok(res, updated);
}

export async function remove(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const updated = await service.deactivateUom(companyId, String(req.params.id));
  ok(res, updated);
}

export async function listConversions(_req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const data = await service.listUomConversions(companyId);
  ok(res, data);
}

export async function upsertConversion(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const data = parseBody(createConversionSchema, req.body, res);
  if (!data) return;

  if (data.fromUomId === data.toUomId) {
    fail(res, 400, "fromUomId and toUomId must be different");
    return;
  }

  const record = await service.upsertUomConversion(companyId, data);
  created(res, record);
}

export async function removeConversion(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const deleted = await service.deleteUomConversion(
    companyId,
    String(req.params.id)
  );
  if (!deleted) {
    fail(res, 404, "Conversion not found");
    return;
  }

  ok(res, deleted);
}
