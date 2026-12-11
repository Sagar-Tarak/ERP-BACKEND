import type { Request, Response } from "express";
import { created, ok } from "../../shared/http/response";
import { parseBody } from "../../shared/validation/validate";
import {
  assignSubscriptionSchema,
  createFeatureSchema,
  createPlanSchema,
  updatePlanSchema,
  upsertFeatureOverrideSchema,
} from "./platform.schema";
import * as service from "./platform.service";

export async function listPlans(_req: Request, res: Response) {
  const data = await service.listPlans();
  ok(res, data);
}

export async function createPlan(req: Request, res: Response) {
  const user = res.locals.user as { id: string };
  const data = parseBody(createPlanSchema, req.body, res);
  if (!data) return;

  const plan = await service.createPlan(data);
  await service.recordAuditLog({
    userId: user.id,
    action: "create",
    tableName: "plans",
    recordId: plan.id,
    newValues: plan,
  });
  created(res, plan);
}

export async function updatePlan(req: Request, res: Response) {
  const user = res.locals.user as { id: string };
  const data = parseBody(updatePlanSchema, req.body, res);
  if (!data) return;

  const updated = await service.updatePlan(String(req.params.id), data);
  await service.recordAuditLog({
    userId: user.id,
    action: "update",
    tableName: "plans",
    recordId: updated.id,
    newValues: data,
  });
  ok(res, updated);
}

export async function deletePlan(req: Request, res: Response) {
  const user = res.locals.user as { id: string };
  const deleted = await service.deletePlan(String(req.params.id));
  await service.recordAuditLog({
    userId: user.id,
    action: "delete",
    tableName: "plans",
    recordId: deleted.id,
    oldValues: deleted,
  });
  ok(res, deleted);
}

export async function listSubscriptions(_req: Request, res: Response) {
  const data = await service.listSubscriptions();
  ok(res, data);
}

export async function assignSubscription(req: Request, res: Response) {
  const user = res.locals.user as { id: string };
  const data = parseBody(assignSubscriptionSchema, req.body, res);
  if (!data) return;

  const sub = await service.assignSubscription(user.id, data);
  await service.recordAuditLog({
    companyId: data.companyId,
    userId: user.id,
    action: "update",
    tableName: "subscriptions",
    recordId: sub.id,
    newValues: data,
  });
  ok(res, sub);
}

export async function listFeatures(_req: Request, res: Response) {
  const data = await service.listFeatures();
  ok(res, data);
}

export async function createFeature(req: Request, res: Response) {
  const user = res.locals.user as { id: string };
  const data = parseBody(createFeatureSchema, req.body, res);
  if (!data) return;

  const feature = await service.createFeature(data);
  await service.recordAuditLog({
    userId: user.id,
    action: "create",
    tableName: "features",
    recordId: feature.key,
    newValues: feature,
  });
  created(res, feature);
}

export async function listCompanyOverrides(req: Request, res: Response) {
  const data = await service.listCompanyOverrides(String(req.params.companyId));
  ok(res, data);
}

export async function upsertCompanyOverride(req: Request, res: Response) {
  const user = res.locals.user as { id: string };
  const companyId = String(req.params.companyId);
  const data = parseBody(upsertFeatureOverrideSchema, req.body, res);
  if (!data) return;

  const override = await service.upsertCompanyOverride(
    companyId,
    user.id,
    data,
  );
  await service.recordAuditLog({
    companyId,
    userId: user.id,
    action: "update",
    tableName: "company_feature_overrides",
    recordId: override.id,
    newValues: data,
  });
  ok(res, override);
}

export async function listAuditLogs(req: Request, res: Response) {
  const limit = Number(req.query.limit) || 100;
  const data = await service.listAuditLogs(limit);
  ok(res, data);
}
