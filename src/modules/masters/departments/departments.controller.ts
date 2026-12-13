import type { Request, Response } from "express";
import { created, ok } from "../../../shared/http/response";
import * as service from "./departments.service";

export async function list(_req: Request, res: Response) {
  const rows = await service.listDepartments(
    res.locals.companyId,
    res.locals.validatedQuery,
  );
  ok(res, rows);
}

export async function lookup(_req: Request, res: Response) {
  const rows = await service.lookupDepartments(
    res.locals.companyId,
    res.locals.validatedQuery,
  );
  ok(res, rows);
}

export async function getById(_req: Request, res: Response) {
  const record = await service.getDepartmentById(
    res.locals.companyId,
    res.locals.validatedParams.id,
  );
  ok(res, record);
}

export async function create(req: Request, res: Response) {
  const record = await service.createDepartment(res.locals.companyId, req.body);
  created(res, record);
}

export async function update(req: Request, res: Response) {
  const record = await service.updateDepartment(
    res.locals.companyId,
    res.locals.validatedParams.id,
    req.body,
  );
  ok(res, record);
}

export async function remove(_req: Request, res: Response) {
  const record = await service.deleteDepartment(
    res.locals.companyId,
    res.locals.validatedParams.id,
  );
  ok(res, record);
}
