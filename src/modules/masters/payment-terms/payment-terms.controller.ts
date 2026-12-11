import type { Request, Response } from "express";
import { created, ok } from "../../../shared/http/response";
import { parseBody } from "../../../shared/validation/validate";
import {
  createPaymentTermSchema,
  updatePaymentTermSchema,
} from "./payment-terms.schema";
import * as service from "./payment-terms.service";

export async function list(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const search = typeof req.query.search === "string" ? req.query.search.trim() : undefined;
  const activeOnly = req.query.activeOnly === "true";

  const rows = await service.listPaymentTerms(companyId, {
    search,
    activeOnly,
  });
  ok(res, rows);
}

export async function create(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const data = parseBody(createPaymentTermSchema, req.body, res);
  if (!data) return;

  const record = await service.createPaymentTerm(companyId, data);
  created(res, record);
}

export async function update(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const data = parseBody(updatePaymentTermSchema, req.body, res);
  if (!data) return;

  const record = await service.updatePaymentTerm(
    companyId,
    String(req.params.id),
    data
  );
  ok(res, record);
}

export async function remove(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const record = await service.deletePaymentTerm(
    companyId,
    String(req.params.id)
  );
  ok(res, record);
}
