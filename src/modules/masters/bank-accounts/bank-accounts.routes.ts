import { Router } from "express";
import { auditMutations } from "../../../middleware/audit";
import { z } from "zod";
import {
  validateBody,
  validateParams,
  validateQuery,
  listQuerySchema,
} from "../../../shared/validation/validate";
import * as schema from "./bank-accounts.schema";
import {
  requireAuth,
  requireCompany,
  requirePermission,
} from "../../../middleware/auth";
import * as controller from "./bank-accounts.controller";

const router = Router();
router.use(requireAuth, requireCompany, auditMutations("bank_accounts"));

router.get("/", validateQuery(listQuerySchema), controller.list);
router.get(
  "/:id",
  validateQuery(listQuerySchema),
  validateParams(z.object({ id: z.string().trim().min(1) })),
  controller.getById,
);
router.post(
  "/",
  requirePermission("masters:accounts:write"),
  validateBody(schema.createBankAccountSchema),
  controller.create,
);
router.put(
  "/:id",
  validateParams(z.object({ id: z.string().trim().min(1) })),
  requirePermission("masters:accounts:write"),
  validateBody(schema.updateBankAccountSchema),
  controller.update,
);
router.delete(
  "/:id",
  validateParams(z.object({ id: z.string().trim().min(1) })),
  requirePermission("masters:accounts:write"),
  controller.remove,
);

export default router;
