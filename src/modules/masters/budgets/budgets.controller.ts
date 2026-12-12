import type { Request, Response } from "express";
import { created, ok } from "../../../shared/http/response";
import * as service from "./budgets.service";
import { optionalPagination } from "../../../shared/db/pagination";

export async function list(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const financialYear =
    typeof res.locals.validatedQuery.financialYear === "string"
      ? res.locals.validatedQuery.financialYear.trim()
      : undefined;
  const departmentId =
    typeof res.locals.validatedQuery.departmentId === "string"
      ? res.locals.validatedQuery.departmentId.trim()
      : undefined;
  const costCenterId =
    typeof res.locals.validatedQuery.costCenterId === "string"
      ? res.locals.validatedQuery.costCenterId.trim()
      : undefined;

  const rows = await service.listBudgets(companyId, {
    financialYear,
    departmentId,
    costCenterId,
    pagination: optionalPagination(res.locals.validatedQuery),
  });
  ok(res, rows);
}

export async function create(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const user = res.locals.user;
  const data = req.body;

  const record = await service.createBudget(companyId, user.id, data);
  created(res, record);
}

export async function update(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const data = req.body;

  const record = await service.updateBudget(
    companyId,
    String(res.locals.validatedParams?.id),
    data,
  );
  ok(res, record);
}
