import type { Request, Response } from "express";
import { created, ok } from "../../../shared/http/response";
import * as service from "./bank-accounts.service";
import { optionalPagination } from "../../../shared/db/pagination";

export async function list(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const search =
    typeof res.locals.validatedQuery.search === "string"
      ? res.locals.validatedQuery.search.trim()
      : undefined;
  const activeOnly = res.locals.validatedQuery.activeOnly === "true";

  const rows = await service.listBankAccounts(companyId, {
    search,
    activeOnly,
    pagination: optionalPagination(res.locals.validatedQuery),
  });
  ok(res, rows);
}

export async function getById(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const record = await service.getBankAccountById(
    companyId,
    String(res.locals.validatedParams?.id),
  );
  ok(res, record);
}

export async function create(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const user = res.locals.user;
  const data = req.body;

  const record = await service.createBankAccount(companyId, user.id, data);
  created(res, record);
}

export async function update(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const data = req.body;

  const record = await service.updateBankAccount(
    companyId,
    String(res.locals.validatedParams?.id),
    data,
  );
  ok(res, record);
}

export async function remove(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const record = await service.deleteBankAccount(
    companyId,
    String(res.locals.validatedParams?.id),
  );
  ok(res, record);
}
