import type { Request, Response } from "express";
import { created, fail, ok } from "../../../shared/http/response";
import * as service from "./uom.service";
import { optionalPagination } from "../../../shared/db/pagination";

export async function list(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const search =
    typeof res.locals.validatedQuery.search === "string"
      ? res.locals.validatedQuery.search.trim()
      : undefined;
  const activeOnly = res.locals.validatedQuery.activeOnly === "true";

  const data = await service.listUoms(companyId, {
    search,
    activeOnly,
    pagination: optionalPagination(res.locals.validatedQuery),
  });
  ok(res, data);
}

export async function create(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const data = req.body;

  const record = await service.createUom(companyId, data);
  created(res, record);
}

export async function update(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const data = req.body;

  const updated = await service.updateUom(
    companyId,
    String(res.locals.validatedParams?.id),
    data,
  );
  ok(res, updated);
}

export async function remove(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const updated = await service.deactivateUom(
    companyId,
    String(res.locals.validatedParams?.id),
  );
  ok(res, updated);
}

export async function listConversions(_req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const data = await service.listUomConversions(companyId);
  ok(res, data);
}

export async function upsertConversion(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const data = req.body;

  if (data.fromUomId === data.toUomId) {
    fail(res, 400, "fromUomId and toUomId must be different");
    return;
  }

  const record = await service.upsertUomConversion(companyId, data);
  created(res, record);
}

export async function removeConversion(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const deleted = await service.deleteUomConversion(
    companyId,
    String(res.locals.validatedParams?.id),
  );

  ok(res, deleted);
}
