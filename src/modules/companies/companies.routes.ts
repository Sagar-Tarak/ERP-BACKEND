import { idParamSchema } from "../../shared/validation/common.schemas";
import { Router } from "express";
import { auditMutations } from "../../middleware/audit";
import { z } from "zod";
import {
  validateBody,
  validateParams,
  validateQuery,
  listQuerySchema,
} from "../../shared/validation/validate";
import * as schema from "./companies.schema";
import { updateAccountingSettingsSchema } from "./accounting-settings.service";
import {
  requireAuth,
  requireCompany,
  requirePermission,
  requireSuperAdmin,
} from "../../middleware/auth";
import * as controller from "./companies.controller";

const router = Router();

router.use(requireAuth, auditMutations("companies"));

// Super-admin & user-level routes (no x-company-id required)
router.get(
  "/stats",
  validateQuery(listQuerySchema),
  requireSuperAdmin,
  controller.getStats,
);
router.get("/", validateQuery(listQuerySchema), controller.listMyCompanies);
router.post(
  "/",
  requireSuperAdmin,
  validateBody(schema.createCompanySchema),
  controller.create,
);
router.put(
  "/:id",
  validateParams(idParamSchema),
  requireSuperAdmin,
  validateBody(schema.updateCompanySchema),
  controller.updateById,
);
router.patch(
  "/:id/status",
  validateParams(idParamSchema),
  requireSuperAdmin,
  validateBody(schema.updateCompanyStatusSchema),
  controller.setStatus,
);
router.post(
  "/:id/invitations",
  validateParams(idParamSchema),
  requireSuperAdmin,
  validateBody(schema.createInvitationSchema),
  controller.inviteAsSuperAdmin,
);
router.post(
  "/invitations/:token/accept",
  validateParams(z.object({ token: z.string().trim().min(1) })),
  controller.acceptInvitation,
);

// Company-scoped routes (require active company membership)
router.get(
  "/current",
  validateQuery(listQuerySchema),
  requireCompany,
  requirePermission("company:read"),
  controller.getCurrent,
);
router.put(
  "/current",
  requireCompany,
  requirePermission("company:update"),
  validateBody(schema.updateCompanySchema),
  controller.updateCurrent,
);

router.get(
  "/accounting-settings",
  validateQuery(listQuerySchema),
  requireCompany,
  requirePermission("accounting:read"),
  controller.getCompanyAccountingSettings,
);
router.put(
  "/accounting-settings",
  requireCompany,
  requirePermission("accounting:update"),
  validateBody(updateAccountingSettingsSchema),
  controller.updateCompanyAccountingSettings,
);

router.get(
  "/members",
  validateQuery(listQuerySchema),
  requireCompany,
  requirePermission("members:manage"),
  controller.listMembers,
);
router.put(
  "/members/:memberId",
  validateParams(z.object({ memberId: z.string().trim().min(1) })),
  requireCompany,
  requirePermission("members:manage"),
  validateBody(schema.updateMemberSchema),
  controller.updateMember,
);

router.get(
  "/invitations",
  validateQuery(listQuerySchema),
  requireCompany,
  requirePermission("members:manage"),
  controller.listInvitations,
);
router.post(
  "/invitations",
  requireCompany,
  requirePermission("members:manage"),
  validateBody(schema.createInvitationSchema),
  controller.createInvitation,
);
router.delete(
  "/invitations/:id",
  validateParams(idParamSchema),
  requireCompany,
  requirePermission("members:manage"),
  controller.revokeInvitation,
);

// Super-admin company detail & direct user management (kept after static routes)
router.get(
  "/:id",
  validateQuery(listQuerySchema),
  validateParams(idParamSchema),
  requireSuperAdmin,
  controller.getById,
);
router.post(
  "/:id/users",
  validateParams(idParamSchema),
  requireSuperAdmin,
  validateBody(schema.createCompanyUserSchema),
  controller.createUserAsSuperAdmin,
);
router.put(
  "/:id/users/:memberId",
  validateParams(
    z.object({
      id: z.string().trim().min(1),
      memberId: z.string().trim().min(1),
    }),
  ),
  requireSuperAdmin,
  validateBody(schema.updateMemberSchema.omit({ role: true }).strict()),
  controller.updateUserAsSuperAdmin,
);

export default router;
