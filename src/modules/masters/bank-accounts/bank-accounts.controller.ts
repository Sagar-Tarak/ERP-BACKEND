import type { Request, Response } from "express";
import { created, ok } from "../../../shared/http/response";
import { parseBody } from "../../../shared/validation/validate";
import {
  createBankAccountSchema,
  updateBankAccountSchema,
} from "./bank-accounts.schema";
import * as service from "./bank-accounts.service";

export async function list(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const search = typeof req.query.search === "string" ? req.query.search.trim() : undefined;
  const activeOnly = req.query.activeOnly === "true";

  const rows = await service.listBankAccounts(companyId, { search, activeOnly });
  ok(res, rows);
}

export async function getById(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const record = await service.getBankAccountById(
    companyId,
    String(req.params.id)
  );
  ok(res, record);
}

export async function create(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const user = res.locals.user as { id: string };
  const data = parseBody(createBankAccountSchema, req.body, res);
  if (!data) return;

  const record = await service.createBankAccount(companyId, user.id, data);
  created(res, record);
}

export async function update(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const data = parseBody(updateBankAccountSchema, req.body, res);
  if (!data) return;

  const record = await service.updateBankAccount(
    companyId,
    String(req.params.id),
    data
  );
  ok(res, record);
}

export async function remove(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const record = await service.deleteBankAccount(
    companyId,
    String(req.params.id)
  );
  ok(res, record);
}
