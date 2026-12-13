import { Router } from "express";
import { z } from "zod";
import {
  requireAuth,
  requireCompany,
  requirePermission,
  requireSuperAdmin,
} from "../../middleware/auth";
import { validateBody, validateParams } from "../../shared/validation/validate";
import { ok } from "../../shared/http/response";
import {
  getCompanyAccess,
  getMemberEffectiveAccess,
  previewCompanyAccess,
  updateCompanyModules,
  updateCompanyRoles,
} from "./access.service";
import {
  memberAccessSchema,
  modulesPolicySchema,
  previewAccessSchema,
  rolesPolicySchema,
} from "./access.schema";
import { updateMember } from "../../modules/companies/company-members.service";
const router = Router();

router.get(
  "/current/access",
  requireAuth,
  requireCompany,
  requirePermission("members:manage"),
  async (_req, res) => {
    ok(res, await getCompanyAccess(res.locals.companyId));
  },
);
router.put(
  "/current/access/roles",
  requireAuth,
  requireCompany,
  requirePermission("members:manage"),
  validateBody(rolesPolicySchema),
  async (req, res) => {
    ok(
      res,
      await updateCompanyRoles(
        res.locals.companyId,
        res.locals.user.id,
        req.body,
      ),
    );
  },
);
router.put(
  "/current/access/members/:memberId",
  requireAuth,
  requireCompany,
  requirePermission("members:manage"),
  validateParams(z.object({ memberId: z.string().min(1) })),
  validateBody(memberAccessSchema),
  async (req, res) => {
    await updateMember(
      res.locals.companyId,
      res.locals.validatedParams.memberId,
      req.body,
      res.locals.user.id,
    );
    ok(res, await getCompanyAccess(res.locals.companyId));
  },
);

router.put(
  "/:id/access/modules",
  requireAuth,
  requireSuperAdmin,
  validateParams(z.object({ id: z.string().min(1) })),
  validateBody(modulesPolicySchema),
  async (req, res) => {
    ok(
      res,
      await updateCompanyModules(
        res.locals.validatedParams.id,
        res.locals.user.id,
        req.body,
      ),
    );
  },
);

router.get(
  "/:id/access",
  requireAuth,
  requireSuperAdmin,
  validateParams(z.object({ id: z.string().min(1) })),
  async (_req, res) => {
    ok(res, await getCompanyAccess(res.locals.validatedParams.id));
  },
);
router.get(
  "/:id/access/members/:memberId",
  requireAuth,
  requireSuperAdmin,
  validateParams(
    z.object({ id: z.string().min(1), memberId: z.string().min(1) }),
  ),
  async (_req, res) => {
    ok(
      res,
      await getMemberEffectiveAccess(
        res.locals.validatedParams.id,
        res.locals.validatedParams.memberId,
      ),
    );
  },
);
router.post(
  "/:id/access/preview",
  requireAuth,
  requireSuperAdmin,
  validateParams(z.object({ id: z.string().min(1) })),
  validateBody(previewAccessSchema),
  async (req, res) => {
    ok(
      res,
      await previewCompanyAccess(res.locals.validatedParams.id, req.body),
    );
  },
);
export default router;
