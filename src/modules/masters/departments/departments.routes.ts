import { Router } from "express";
import { auditMutations } from "../../../middleware/audit";
import { z } from "zod";
import {
  validateBody,
  validateParams,
  validateQuery,
  listQuerySchema,
} from "../../../shared/validation/validate";
import * as schema from "./departments.schema";
import {
  requireAuth,
  requireCompany,
  requirePermission,
} from "../../../middleware/auth";
import * as controller from "./departments.controller";

const router = Router();
router.use(requireAuth, requireCompany, auditMutations("departments"));

router.get("/", validateQuery(listQuerySchema), controller.list);
router.post(
  "/",
  requirePermission("masters:inventory:delete"),
  validateBody(schema.createDepartmentSchema),
  controller.create,
);
router.put(
  "/:id",
  validateParams(z.object({ id: z.string().trim().min(1) })),
  requirePermission("masters:inventory:delete"),
  validateBody(schema.updateDepartmentSchema),
  controller.update,
);
router.delete(
  "/:id",
  validateParams(z.object({ id: z.string().trim().min(1) })),
  requirePermission("masters:finance:delete"),
  controller.remove,
);

export default router;
