import type { Request, Response } from "express";
import { created, ok, paginated } from "../../../shared/http/response";
import * as service from "./purchase-requests.service";
import { workflowPolicySchema } from "../../../core/access/workflow-policy";

const permissionsOf = (res: Response): readonly string[] =>
  res.locals.authoritySnapshot?.authority.permissions ?? [];
const sanctionRequiredOf = (res: Response) =>
  workflowPolicySchema.parse(
    res.locals.authoritySnapshot?.member?.companies.workflowConfig ?? {},
  ).prSanctionRequired;

export async function list(_req: Request, res: Response) {
  const { rows, meta } = await service.listPurchaseRequests(
    res.locals.companyId,
    res.locals.validatedQuery,
    permissionsOf(res),
    sanctionRequiredOf(res),
  );
  paginated(res, rows, meta);
}

export async function getById(_req: Request, res: Response) {
  ok(
    res,
    await service.getPurchaseRequestById(
      res.locals.companyId,
      res.locals.validatedParams.id,
      permissionsOf(res),
      sanctionRequiredOf(res),
    ),
  );
}

export async function create(req: Request, res: Response) {
  created(
    res,
    await service.createPurchaseRequest(
      res.locals.companyId,
      res.locals.user.id,
      req.body,
      permissionsOf(res),
      sanctionRequiredOf(res),
    ),
  );
}

export async function update(req: Request, res: Response) {
  ok(
    res,
    await service.updatePurchaseRequest(
      res.locals.companyId,
      res.locals.validatedParams.id,
      res.locals.user.id,
      req.body,
      permissionsOf(res),
      sanctionRequiredOf(res),
    ),
  );
}

export async function submit(_req: Request, res: Response) {
  ok(
    res,
    await service.transitionPurchaseRequest(
      res.locals.companyId,
      res.locals.validatedParams.id,
      res.locals.user.id,
      "SUBMIT",
      permissionsOf(res),
      undefined,
      sanctionRequiredOf(res),
    ),
  );
}

export async function approve(_req: Request, res: Response) {
  ok(
    res,
    await service.transitionPurchaseRequest(
      res.locals.companyId,
      res.locals.validatedParams.id,
      res.locals.user.id,
      "APPROVE",
      permissionsOf(res),
      undefined,
      sanctionRequiredOf(res),
    ),
  );
}

export async function reject(req: Request, res: Response) {
  ok(
    res,
    await service.transitionPurchaseRequest(
      res.locals.companyId,
      res.locals.validatedParams.id,
      res.locals.user.id,
      "REJECT",
      permissionsOf(res),
      req.body.reason,
      sanctionRequiredOf(res),
    ),
  );
}

export async function cancel(_req: Request, res: Response) {
  ok(
    res,
    await service.transitionPurchaseRequest(
      res.locals.companyId,
      res.locals.validatedParams.id,
      res.locals.user.id,
      "CANCEL",
      permissionsOf(res),
      undefined,
      sanctionRequiredOf(res),
    ),
  );
}
