import type { Request, Response } from "express";
import { created, ok } from "../../../shared/http/response";
import * as service from "./bank-accounts.service";

export async function list(_req: Request, res: Response) {
  const rows = await service.listBankAccounts(
    res.locals.companyId,
    res.locals.validatedQuery,
  );
  ok(res, rows);
}

export async function lookup(_req: Request, res: Response) {
  const rows = await service.lookupBankAccounts(
    res.locals.companyId,
    res.locals.validatedQuery,
  );
  ok(res, rows);
}

export async function getById(_req: Request, res: Response) {
  const record = await service.getBankAccountById(
    res.locals.companyId,
    res.locals.validatedParams.id,
  );
  ok(res, record);
}

export async function create(req: Request, res: Response) {
  const record = await service.createBankAccount(
    res.locals.companyId,
    res.locals.user.id,
    req.body,
  );
  created(res, record);
}

export async function update(req: Request, res: Response) {
  const record = await service.updateBankAccount(
    res.locals.companyId,
    res.locals.validatedParams.id,
    req.body,
  );
  ok(res, record);
}

export async function remove(_req: Request, res: Response) {
  const record = await service.deleteBankAccount(
    res.locals.companyId,
    res.locals.validatedParams.id,
  );
  ok(res, record);
}
