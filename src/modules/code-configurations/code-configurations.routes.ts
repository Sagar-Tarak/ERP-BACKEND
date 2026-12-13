import { Router } from "express";
import { z } from "zod";
import {
  validateBody,
  validateParams,
  validateQuery,
  listQuerySchema,
} from "../../shared/validation/validate";
import * as schema from "./code-configurations.schema";
import {
  requireAuth,
  requireCompany,
  requirePermission,
} from "../../middleware/auth";
import * as controller from "./code-configurations.controller";

const router = Router();
router.use(requireAuth, requireCompany, requirePermission("code_config:read"));

const adminOnly = requirePermission("code_config:update");

router.get("/", validateQuery(listQuerySchema), controller.list);
router.post(
  "/preview",
  validateBody(schema.codeConfigBodySchema),
  controller.preview,
);
router.put(
  "/",
  adminOnly,
  validateBody(schema.bulkCodeConfigSchema),
  controller.bulkUpsert,
);

router.get(
  "/:module",
  validateQuery(listQuerySchema),
  validateParams(z.object({ module: schema.codeModuleSchema })),
  controller.getByModule,
);
router.put(
  "/:module",
  validateParams(z.object({ module: schema.codeModuleSchema })),
  adminOnly,
  validateBody(schema.codeConfigBodySchema),
  controller.upsert,
);
router.delete(
  "/:module",
  validateParams(z.object({ module: schema.codeModuleSchema })),
  adminOnly,
  controller.resetToDefault,
);
router.put(
  "/:module/sequence",
  validateParams(z.object({ module: schema.codeModuleSchema })),
  adminOnly,
  validateBody(schema.setSequenceSchema),
  controller.setSequence,
);

export default router;
