import { Router } from "express";
import { z } from "zod";
import { requireAuth, requireSuperAdmin } from "../../middleware/auth";
import { validateBody, validateParams } from "../../shared/validation/validate";
import { ok } from "../../shared/http/response";
import {
  getCompanyAccess,
  getMemberEffectiveAccess,
  previewCompanyAccess,
  updateCompanyPolicy,
} from "./access.service";
import {
  memberAccessSchema,
  policySchema,
  previewAccessSchema,
} from "./access.schema";
import { updateMember } from "../../modules/companies/company-members.service";
const router = Router();

router.get(
  "/:id/access",
  requireAuth,
  requireSuperAdmin,
  validateParams(z.object({ id: z.string().min(1) })),
  async (_req, res) => {
    ok(res, await getCompanyAccess(res.locals.validatedParams.id));
  },
);
router.put(
  "/:id/access",
  requireAuth,
  requireSuperAdmin,
  validateParams(z.object({ id: z.string().min(1) })),
  validateBody(policySchema),
  async (req, res) => {
    ok(
      res,
      await updateCompanyPolicy(
        res.locals.validatedParams.id,
        res.locals.user.id,
        req.body,
      ),
    );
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
router.put(
  "/:id/access/members/:memberId",
  requireAuth,
  requireSuperAdmin,
  validateParams(
    z.object({ id: z.string().min(1), memberId: z.string().min(1) }),
  ),
  validateBody(memberAccessSchema),
  async (req, res) => {
    await updateMember(
      res.locals.validatedParams.id,
      res.locals.validatedParams.memberId,
      req.body,
      res.locals.user.id,
    );
    ok(res, await getCompanyAccess(res.locals.validatedParams.id));
  },
);
export default router;
