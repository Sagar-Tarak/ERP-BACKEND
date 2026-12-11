import { Router } from "express";
import { requireAuth, requireCompany, requireRole } from "../../middleware/auth";
import * as controller from "./code-configurations.controller";

const router = Router();
router.use(requireAuth, requireCompany);

const adminOnly = requireRole("owner", "admin");

router.get("/", controller.list);
router.post("/preview", controller.preview);
router.put("/", adminOnly, controller.bulkUpsert);

router.get("/:module", controller.getByModule);
router.put("/:module", adminOnly, controller.upsert);
router.delete("/:module", adminOnly, controller.resetToDefault);
router.put("/:module/sequence", adminOnly, controller.setSequence);

export default router;
