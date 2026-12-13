import type { Request, Response } from "express";
import { created, ok } from "../../../shared/http/response";
import * as service from "./account-groups.service";

export async function list(_req: Request, res: Response) {
  const rows = await service.listAccountGroups(
    res.locals.companyId,
    res.locals.validatedQuery,
  );
  ok(res, rows);
}

export async function lookup(_req: Request, res: Response) {
  const rows = await service.lookupAccountGroups(
    res.locals.companyId,
    res.locals.validatedQuery,
  );
  ok(res, rows);
}

export async function getById(_req: Request, res: Response) {
  const record = await service.getAccountGroupById(
    res.locals.companyId,
    res.locals.validatedParams.id,
  );
  ok(res, record);
}

export async function create(req: Request, res: Response) {
  const record = await service.createAccountGroup(
    res.locals.companyId,
    res.locals.user.id,
    req.body,
  );
  created(res, record);
}

export async function update(req: Request, res: Response) {
  const record = await service.updateAccountGroup(
    res.locals.companyId,
    res.locals.validatedParams.id,
    req.body,
  );
  ok(res, record);
}

export async function remove(_req: Request, res: Response) {
  const record = await service.deleteAccountGroup(
    res.locals.companyId,
    res.locals.validatedParams.id,
  );
  ok(res, record);
}
