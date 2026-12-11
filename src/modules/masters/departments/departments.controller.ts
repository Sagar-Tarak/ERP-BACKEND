import type { Request, Response } from "express";
import { created, ok } from "../../../shared/http/response";
import { parseBody } from "../../../shared/validation/validate";
import {
  createDepartmentSchema,
  updateDepartmentSchema,
} from "./departments.schema";
import * as service from "./departments.service";

export async function list(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const search = typeof req.query.search === "string" ? req.query.search.trim() : undefined;
  const activeOnly = req.query.activeOnly === "true";

  const rows = await service.listDepartments(companyId, { search, activeOnly });
  ok(res, rows);
}

export async function create(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const data = parseBody(createDepartmentSchema, req.body, res);
  if (!data) return;

  const record = await service.createDepartment(companyId, data);
  created(res, record);
}

export async function update(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const data = parseBody(updateDepartmentSchema, req.body, res);
  if (!data) return;

  const record = await service.updateDepartment(
    companyId,
    String(req.params.id),
    data
  );
  ok(res, record);
}

export async function remove(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const record = await service.deleteDepartment(
    companyId,
    String(req.params.id)
  );
  ok(res, record);
}
