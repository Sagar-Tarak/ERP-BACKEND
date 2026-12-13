import { Router, type RequestHandler } from "express";
import type { z } from "zod";
import {
  requireAuth,
  requireCompany,
  requirePermission,
  requireAnyPermission,
} from "../../middleware/auth";
import { auditMutations } from "../../middleware/audit";
import { lookupQuerySchema } from "../db/lookup";
import { idParamSchema } from "../validation/common.schemas";
import {
  listQuerySchema,
  validateBody,
  validateParams,
  validateQuery,
} from "../validation/validate";

type MasterHandlers = {
  list: RequestHandler;
  lookup: RequestHandler;
  getById: RequestHandler;
  create: RequestHandler;
  update: RequestHandler;
  remove?: RequestHandler;
};
export function createMasterRouter(options: {
  auditTable: string;
  permissions: { write: string; delete?: string };
  createSchema: z.ZodTypeAny;
  updateSchema: z.ZodTypeAny;
  controller: MasterHandlers;
}) {
  const router = Router();
  const { controller } = options;
  router.use(requireAuth, requireCompany, auditMutations(options.auditTable));
  router.get(
    "/lookup",
    requireAnyPermission(["masters:lookup", "masters:read"]),
    validateQuery(lookupQuerySchema),
    controller.lookup,
  );
  router.get(
    "/",
    requirePermission("masters:read"),
    validateQuery(listQuerySchema),
    controller.list,
  );
  router.get(
    "/:id",
    requirePermission("masters:read"),
    validateParams(idParamSchema),
    controller.getById,
  );
  router.post(
    "/",
    requirePermission(options.permissions.write),
    validateBody(options.createSchema),
    controller.create,
  );
  router.put(
    "/:id",
    requirePermission(options.permissions.write),
    validateParams(idParamSchema),
    validateBody(options.updateSchema),
    controller.update,
  );
  if (options.permissions.delete && controller.remove) {
    router.delete(
      "/:id",
      requirePermission(options.permissions.delete),
      validateParams(idParamSchema),
      controller.remove,
    );
  }
  return router;
}
