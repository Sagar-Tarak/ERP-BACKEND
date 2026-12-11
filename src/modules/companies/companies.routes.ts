import { Router } from "express";
import {
  requireAuth,
  requireCompany,
  requireRole,
  requireSuperAdmin,
} from "../../middleware/auth";
import * as controller from "./companies.controller";

const router = Router();

router.use(requireAuth);

// Super-admin & user-level routes (no x-company-id required)
router.get("/stats", requireSuperAdmin, controller.getStats);
router.get("/", controller.listMyCompanies);
router.post("/", requireSuperAdmin, controller.create);
router.put("/:id", requireSuperAdmin, controller.updateById);
router.patch("/:id/status", requireSuperAdmin, controller.setStatus);
router.post("/:id/invitations", requireSuperAdmin, controller.inviteAsSuperAdmin);
router.post("/invitations/:token/accept", controller.acceptInvitation);

// Company-scoped routes (require active company membership)
router.get("/current", requireCompany, controller.getCurrent);
router.put(
  "/current",
  requireCompany,
  requireRole("owner", "admin"),
  controller.updateCurrent
);

router.get(
  "/accounting-settings",
  requireCompany,
  controller.getCompanyAccountingSettings
);
router.put(
  "/accounting-settings",
  requireCompany,
  requireRole("owner", "admin", "accounts"),
  controller.updateCompanyAccountingSettings
);

router.get("/members", requireCompany, controller.listMembers);
router.put(
  "/members/:memberId",
  requireCompany,
  requireRole("owner", "admin"),
  controller.updateMember
);

router.get(
  "/invitations",
  requireCompany,
  requireRole("owner", "admin"),
  controller.listInvitations
);
router.post(
  "/invitations",
  requireCompany,
  requireRole("owner", "admin"),
  controller.createInvitation
);
router.delete(
  "/invitations/:id",
  requireCompany,
  requireRole("owner", "admin"),
  controller.revokeInvitation
);

// Super-admin company detail & direct user management (kept after static routes)
router.get("/:id", requireSuperAdmin, controller.getById);
router.post("/:id/users", requireSuperAdmin, controller.createUserAsSuperAdmin);
router.put(
  "/:id/users/:memberId",
  requireSuperAdmin,
  controller.updateUserAsSuperAdmin
);

export default router;
