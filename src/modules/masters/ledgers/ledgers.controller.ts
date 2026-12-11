import type { Request, Response } from "express";
import {
  buildPaginationMeta,
  parsePagination,
} from "../../../shared/db/pagination";
import { created, ok, paginated } from "../../../shared/http/response";
import { parseBody } from "../../../shared/validation/validate";
import { createLedgerSchema, updateLedgerSchema } from "./ledgers.schema";
import * as service from "./ledgers.service";

export async function list(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const { page, limit, offset, search } = parsePagination(req.query);
  const activeOnly = req.query.activeOnly === "true";
  const groupId =
    typeof req.query.groupId === "string" ? req.query.groupId.trim() : undefined;
  const rawNature = req.query.nature;
  const nature =
    rawNature === "asset" ||
    rawNature === "liability" ||
    rawNature === "equity" ||
    rawNature === "income" ||
    rawNature === "expense"
      ? rawNature
      : undefined;

  const { rows, total } = await service.listLedgers(companyId, {
    search,
    activeOnly,
    groupId,
    nature,
    limit,
    offset,
  });

  paginated(res, rows, buildPaginationMeta(total, page, limit));
}

export async function getById(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const record = await service.getLedgerById(companyId, String(req.params.id));
  ok(res, record);
}

export async function create(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const user = res.locals.user as { id: string };
  const data = parseBody(createLedgerSchema, req.body, res);
  if (!data) return;

  const record = await service.createLedger(companyId, user.id, data);
  created(res, record);
}

export async function update(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const data = parseBody(updateLedgerSchema, req.body, res);
  if (!data) return;

  const record = await service.updateLedger(
    companyId,
    String(req.params.id),
    data
  );
  ok(res, record);
}

export async function remove(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const record = await service.deleteLedger(companyId, String(req.params.id));
  ok(res, record);
}
