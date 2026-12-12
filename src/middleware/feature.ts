import type { Request, Response, NextFunction } from "express";
import { prisma } from "../db/prisma";
import { fail } from "../shared/http/response";

/** Use after requireCompany. An unconfigured feature is disabled. */
export function createRequireFeature(
  featureLookup: (companyId: string, featureKey: string) => Promise<boolean>,
) {
  return function requireFeatureMiddleware(featureKey: string) {
    return async (_req: Request, res: Response, next: NextFunction) => {
      const companyId = res.locals.companyId;
      if (!companyId) {
        fail(res, 400, "Missing company context");
        return;
      }
      if (await featureLookup(companyId, featureKey)) next();
      else fail(res, 403, "Feature is not enabled for this company");
    };
  };
}

export const requireFeature = createRequireFeature(
  async (companyId, featureKey) => {
    const override = await prisma.companyFeatureOverrides.findUnique({
      where: { companyId_featureKey: { companyId, featureKey } },
      select: { isEnabled: true, expiresAt: true },
    });
    if (override && (!override.expiresAt || override.expiresAt > new Date()))
      return override.isEnabled;

    const subscription = await prisma.subscriptions.findUnique({
      where: { companyId },
      select: {
        status: true,
        currentPeriodEnd: true,
        plans: {
          select: {
            status: true,
            planFeatures: {
              where: { featureKey, isEnabled: true },
              select: { id: true },
            },
          },
        },
      },
    });
    return Boolean(
      subscription &&
      (subscription.status === "active" || subscription.status === "trial") &&
      subscription.currentPeriodEnd > new Date() &&
      subscription.plans.status === "active" &&
      subscription.plans.planFeatures.length > 0,
    );
  },
);
