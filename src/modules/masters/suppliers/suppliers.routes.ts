import { Router } from "express";
import { auditMutations } from "../../../middleware/audit";
import {
  requireAnyPermission,
  requireAuth,
  requireCompany,
  requirePermission,
} from "../../../middleware/auth";
import {
  idParamSchema,
  paramsSchema,
} from "../../../shared/validation/common.schemas";
import { lookupQuerySchema } from "../../../shared/db/lookup";
import {
  listQuerySchema,
  validateBody,
  validateParams,
  validateQuery,
} from "../../../shared/validation/validate";
import * as controller from "./suppliers.controller";
import * as schema from "./suppliers.schema";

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
const supplierParam = validateParams(paramsSchema("supplierId"));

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
  canWrite,
  validateBody(schema.createSupplierSchema),
  controller.create,
);
router.put(
  "/:id",
  validateParams(idParamSchema),
  canWrite,
  validateBody(schema.updateSupplierSchema),
  controller.update,
);
router.delete(
  "/:id",
  validateParams(idParamSchema),
  canDelete,
  controller.remove,
);

router.post(
  "/:supplierId/contacts",
  supplierParam,
  canWrite,
  validateBody(schema.supplierContactSchema),
  controller.addContact,
);
router.delete(
  "/:supplierId/contacts/:contactId",
  validateParams(paramsSchema("supplierId", "contactId")),
  canDelete,
  controller.removeContact,
);

router.post(
  "/:supplierId/addresses",
  supplierParam,
  canWrite,
  validateBody(schema.supplierAddressSchema),
  controller.addAddress,
);
router.delete(
  "/:supplierId/addresses/:addressId",
  validateParams(paramsSchema("supplierId", "addressId")),
  canDelete,
  controller.removeAddress,
);

router.post(
  "/:supplierId/items",
  supplierParam,
  canWrite,
  validateBody(schema.upsertSupplierItemSchema),
  controller.upsertItem,
);
router.delete(
  "/:supplierId/items/:itemId",
  validateParams(paramsSchema("supplierId", "itemId")),
  canDelete,
  controller.removeItem,
);

export default router;
