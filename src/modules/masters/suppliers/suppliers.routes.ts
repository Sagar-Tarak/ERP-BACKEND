import { Router } from "express";
import { auditMutations } from "../../../middleware/audit";
import { z } from "zod";
import {
  validateBody,
  validateParams,
  validateQuery,
  listQuerySchema,
} from "../../../shared/validation/validate";
import * as schema from "./suppliers.schema";
import {
  requireAuth,
  requireCompany,
  requirePermission,
} from "../../../middleware/auth";
import * as controller from "./suppliers.controller";

const router = Router();
router.use(
  requireAuth,
  requireCompany,
  auditMutations((req) =>
    req.path.includes("/contacts")
      ? "supplier_contacts"
      : req.path.includes("/addresses")
        ? "supplier_addresses"
        : req.path.includes("/items")
          ? "supplier_items"
          : "suppliers",
  ),
);

const canWrite = requirePermission("masters:inventory:write");
const canDelete = requirePermission("masters:inventory:delete");

router.get("/", validateQuery(listQuerySchema), controller.list);
router.get(
  "/:id",
  validateQuery(listQuerySchema),
  validateParams(z.object({ id: z.string().trim().min(1) })),
  controller.getById,
);
router.post(
  "/",
  canWrite,
  validateBody(schema.createSupplierSchema),
  controller.create,
);
router.put(
  "/:id",
  validateParams(z.object({ id: z.string().trim().min(1) })),
  canWrite,
  validateBody(schema.updateSupplierSchema),
  controller.update,
);
router.delete(
  "/:id",
  validateParams(z.object({ id: z.string().trim().min(1) })),
  canDelete,
  controller.remove,
);

router.post(
  "/:supplierId/contacts",
  validateParams(z.object({ supplierId: z.string().trim().min(1) })),
  canWrite,
  validateBody(schema.supplierContactSchema),
  controller.addContact,
);
router.delete(
  "/:supplierId/contacts/:contactId",
  validateParams(
    z.object({
      supplierId: z.string().trim().min(1),
      contactId: z.string().trim().min(1),
    }),
  ),
  canDelete,
  controller.removeContact,
);

router.post(
  "/:supplierId/addresses",
  validateParams(z.object({ supplierId: z.string().trim().min(1) })),
  canWrite,
  validateBody(schema.supplierAddressSchema),
  controller.addAddress,
);
router.delete(
  "/:supplierId/addresses/:addressId",
  validateParams(
    z.object({
      supplierId: z.string().trim().min(1),
      addressId: z.string().trim().min(1),
    }),
  ),
  canDelete,
  controller.removeAddress,
);

router.post(
  "/:supplierId/items",
  validateParams(z.object({ supplierId: z.string().trim().min(1) })),
  canWrite,
  validateBody(schema.upsertSupplierItemSchema),
  controller.upsertItem,
);
router.delete(
  "/:supplierId/items/:itemId",
  validateParams(
    z.object({
      supplierId: z.string().trim().min(1),
      itemId: z.string().trim().min(1),
    }),
  ),
  canDelete,
  controller.removeItem,
);

export default router;
