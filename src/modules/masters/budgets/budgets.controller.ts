import type { Request, Response } from "express";
import { created, ok } from "../../../shared/http/response";
import { parseBody } from "../../../shared/validation/validate";
import { createBudgetSchema, updateBudgetSchema } from "./budgets.schema";
import * as service from "./budgets.service";

export async function list(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const financialYear =
    typeof req.query.financialYear === "string"
      ? req.query.financialYear.trim()
      : undefined;
  const departmentId =
    typeof req.query.departmentId === "string"
      ? req.query.departmentId.trim()
      : undefined;
  const costCenterId =
    typeof req.query.costCenterId === "string"
      ? req.query.costCenterId.trim()
      : undefined;

  const rows = await service.listBudgets(companyId, {
    financialYear,
    departmentId,
    costCenterId,
  });
  ok(res, rows);
}

export async function create(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const user = res.locals.user as { id: string };
  const data = parseBody(createBudgetSchema, req.body, res);
  if (!data) return;

  const record = await service.createBudget(companyId, user.id, data);
  created(res, record);
}

export async function update(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const data = parseBody(updateBudgetSchema, req.body, res);
  if (!data) return;

  const record = await service.updateBudget(
    companyId,
    String(req.params.id),
    data
  );
  ok(res, record);
}
