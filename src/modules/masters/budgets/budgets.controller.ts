import type { Request, Response } from "express";
import { created, ok } from "../../../shared/http/response";
import * as service from "./budgets.service";

export async function list(_req: Request, res: Response) {
  const rows = await service.listBudgets(
    res.locals.companyId,
    res.locals.validatedQuery,
  );
  ok(res, rows);
}

export async function create(req: Request, res: Response) {
  const record = await service.createBudget(
    res.locals.companyId,
    res.locals.user.id,
    req.body,
  );
  created(res, record);
}

export async function update(req: Request, res: Response) {
  const record = await service.updateBudget(
    res.locals.companyId,
    String(res.locals.validatedParams?.id),
    req.body,
  );
  ok(res, record);
}
