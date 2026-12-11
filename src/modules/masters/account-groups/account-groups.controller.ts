import type { Request, Response } from "express";
import { created, ok } from "../../../shared/http/response";
import { parseBody } from "../../../shared/validation/validate";
import {
  createAccountGroupSchema,
  updateAccountGroupSchema,
} from "./account-groups.schema";
import * as service from "./account-groups.service";

export async function list(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const search = typeof req.query.search === "string" ? req.query.search.trim() : undefined;
  const parentId = typeof req.query.parentId === "string" ? req.query.parentId.trim() : undefined;
  const activeOnly = req.query.activeOnly === "true";
  const rawNature = req.query.nature;
  const nature =
    rawNature === "asset" ||
    rawNature === "liability" ||
    rawNature === "equity" ||
    rawNature === "income" ||
    rawNature === "expense"
      ? rawNature
      : undefined;

  const rows = await service.listAccountGroups(companyId, {
    search,
    activeOnly,
    nature,
    parentId,
  });
  ok(res, rows);
}

export async function create(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const user = res.locals.user as { id: string };
  const data = parseBody(createAccountGroupSchema, req.body, res);
  if (!data) return;

  const record = await service.createAccountGroup(companyId, user.id, data);
  created(res, record);
}

export async function update(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const data = parseBody(updateAccountGroupSchema, req.body, res);
  if (!data) return;

  const record = await service.updateAccountGroup(
    companyId,
    String(req.params.id),
    data
  );
  ok(res, record);
}

export async function remove(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const record = await service.deleteAccountGroup(
    companyId,
    String(req.params.id)
  );
  ok(res, record);
}
