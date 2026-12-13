import type { Request, Response } from "express";
import { ok, created } from "../../../shared/http/response";
import * as service from "./fiscal.service";
export async function list(req: Request, res: Response) {
  const { rows, meta } = await service.listYears(
    res.locals.companyId,
    res.locals.validatedQuery,
  );
  res.json({ success: true, data: rows, meta });
}
export async function create(req: Request, res: Response) {
  created(
    res,
    await service.createYear(
      res.locals.companyId,
      res.locals.user.id,
      req.body,
    ),
  );
}
export async function activate(req: Request, res: Response) {
  ok(
    res,
    await service.activateYear(
      res.locals.companyId,
      res.locals.user.id,
      res.locals.validatedParams.id,
    ),
  );
}
export async function lock(req: Request, res: Response) {
  ok(
    res,
    await service.lockYear(
      res.locals.companyId,
      res.locals.user.id,
      res.locals.validatedParams.id,
    ),
  );
}
export async function close(req: Request, res: Response) {
  ok(
    res,
    await service.closeYear(
      res.locals.companyId,
      res.locals.user.id,
      res.locals.validatedParams.id,
    ),
  );
}
export async function periodLock(req: Request, res: Response) {
  ok(
    res,
    await service.setPeriodLock(
      res.locals.companyId,
      res.locals.user.id,
      res.locals.validatedParams.yearId,
      res.locals.validatedParams.periodId,
      res.locals.validatedParams.action === "lock",
    ),
  );
}
