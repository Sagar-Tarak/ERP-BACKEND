import type { Request, Response } from "express";
import {
  buildPaginationMeta,
  parsePagination,
} from "../../../shared/db/pagination";
import { created, ok, paginated } from "../../../shared/http/response";
import * as service from "./ledgers.service";

export async function list(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const { page, limit, offset, search, sortOrder } = parsePagination(
    res.locals.validatedQuery,
  );
  const activeOnly = res.locals.validatedQuery.activeOnly === "true";
  const groupId =
    typeof res.locals.validatedQuery.groupId === "string"
      ? res.locals.validatedQuery.groupId.trim()
      : undefined;
  const rawNature = res.locals.validatedQuery.nature;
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
    sortOrder,
  });

  paginated(res, rows, buildPaginationMeta(total, page, limit));
}

export async function getById(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const record = await service.getLedgerById(
    companyId,
    String(res.locals.validatedParams?.id),
  );
  ok(res, record);
}

export async function create(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const user = res.locals.user;
  const data = req.body;

  const record = await service.createLedger(companyId, user.id, data);
  created(res, record);
}

export async function update(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const data = req.body;

  const record = await service.updateLedger(
    companyId,
    String(res.locals.validatedParams?.id),
    data,
  );
  ok(res, record);
}

export async function remove(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const record = await service.deleteLedger(
    companyId,
    String(res.locals.validatedParams?.id),
  );
  ok(res, record);
}
