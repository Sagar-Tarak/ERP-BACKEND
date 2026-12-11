import type { Request, Response } from "express";
import { created, ok } from "../../../shared/http/response";
import { parseBody } from "../../../shared/validation/validate";
import {
  createCostCenterSchema,
  updateCostCenterSchema,
} from "./cost-centers.schema";
import * as service from "./cost-centers.service";

export async function list(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const search = typeof req.query.search === "string" ? req.query.search.trim() : undefined;
  const departmentId =
    typeof req.query.departmentId === "string"
      ? req.query.departmentId.trim()
      : undefined;
  const activeOnly = req.query.activeOnly === "true";

  const rows = await service.listCostCenters(companyId, {
    search,
    activeOnly,
    departmentId,
  });
  ok(res, rows);
}

export async function create(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const data = parseBody(createCostCenterSchema, req.body, res);
  if (!data) return;

  const record = await service.createCostCenter(companyId, data);
  created(res, record);
}

export async function update(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const data = parseBody(updateCostCenterSchema, req.body, res);
  if (!data) return;

  const record = await service.updateCostCenter(
    companyId,
    String(req.params.id),
    data
  );
  ok(res, record);
}

export async function remove(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const record = await service.deleteCostCenter(
    companyId,
    String(req.params.id)
  );
  ok(res, record);
}
