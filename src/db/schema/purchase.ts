/**
 * purchase.ts — Full purchase workflow
 * PR → RFQ → Vendor Quotations → PO → GRN → Invoice → Payment
 */

import {
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";
import { companies } from "./tenants";
import {
  costCenters,
  departments,
  items,
  paymentTerms,
  suppliers,
  taxGroups,
  taxRates,
  unitsOfMeasure,
  warehouses,
} from "./masters";
import { approvalInstances } from "./approvals";
import { bankAccounts, vouchers } from "./accounting";
import { users } from "./auth";

// ─── Enums ────────────────────────────────────────────────────────────────────

export const prStatusEnum = pgEnum("pr_status", [
  "draft",
  "submitted",
  "approved",
  "rejected",
  "cancelled",
  "converted",   // converted to RFQ or PO
]);

export const prPriorityEnum = pgEnum("pr_priority", [
  "low",
  "medium",
  "high",
  "urgent",
]);

export const rfqStatusEnum = pgEnum("rfq_status", [
  "draft",
  "sent",
  "closed",
  "cancelled",
]);

export const rfqVendorStatusEnum = pgEnum("rfq_vendor_status", [
  "invited",
  "viewed",
  "quoted",
  "declined",
  "no_response",
]);

export const quotationStatusEnum = pgEnum("quotation_status", [
  "received",
  "under_review",
  "accepted",
  "rejected",
]);

export const poStatusEnum = pgEnum("po_status", [
  "draft",
  "approved",
  "sent",
  "acknowledged",
  "partially_received",
  "received",
  "closed",
  "cancelled",
]);

export const grnStatusEnum = pgEnum("grn_status", [
  "draft",
  "confirmed",
  "cancelled",
]);

export const invoiceStatusEnum = pgEnum("invoice_status", [
  "draft",
  "pending",
  "approved",
  "partially_paid",
  "paid",
  "overdue",
  "cancelled",
]);

export const paymentStatusEnum = pgEnum("payment_status", [
  "pending",
  "completed",
  "failed",
  "cancelled",
]);

export const paymentMethodEnum = pgEnum("payment_method", [
  "bank_transfer",
  "cheque",
  "cash",
  "online",
  "other",
]);

export const returnStatusEnum = pgEnum("return_status", [
  "draft",
  "submitted",
  "approved",
  "sent",
  "completed",
  "cancelled",
]);

// ─── Purchase Requests (PR) ───────────────────────────────────────────────────

export const purchaseRequests = pgTable(
  "purchase_requests",
  {
    id: text("id").primaryKey(),
    companyId: text("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    prNumber: text("pr_number").notNull(),       // PR-2024-25-00001
    title: text("title").notNull(),
    requestedBy: text("requested_by")
      .notNull()
      .references(() => users.id),
    departmentId: text("department_id").references(() => departments.id, {
      onDelete: "set null",
    }),
    costCenterId: text("cost_center_id").references(() => costCenters.id, {
      onDelete: "set null",
    }),
    updatedBy: text("updated_by").references(() => users.id),
    requiredDate: timestamp("required_date"),
    status: prStatusEnum("status").notNull().default("draft"),
    priority: prPriorityEnum("priority").notNull().default("medium"),
    estimatedAmount: numeric("estimated_amount", { precision: 15, scale: 4 }),
    notes: text("notes"),
    // Approval
    approvalInstanceId: text("approval_instance_id").references(
      () => approvalInstances.id,
      { onDelete: "set null" }
    ),
    rejectionReason: text("rejection_reason"),
    // Conversion tracking
    convertedToRfqId: text("converted_to_rfq_id").references(
      (): AnyPgColumn => requestForQuotations.id,
      { onDelete: "set null" }
    ),
    convertedToPoId: text("converted_to_po_id").references(
      (): AnyPgColumn => purchaseOrders.id,
      { onDelete: "set null" }
    ),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => ({
    companyIdx: index("pr_company_idx").on(t.companyId),
    companyNumberUniq: uniqueIndex("pr_company_number_uniq").on(
      t.companyId,
      t.prNumber
    ),
    statusIdx: index("pr_status_idx").on(t.companyId, t.status),
    requestedByIdx: index("pr_requested_by_idx").on(t.requestedBy),
    requiredDateIdx: index("pr_required_date_idx").on(t.companyId, t.requiredDate),
  })
);

export const purchaseRequestItems = pgTable(
  "purchase_request_items",
  {
    id: text("id").primaryKey(),
    prId: text("pr_id")
      .notNull()
      .references(() => purchaseRequests.id, { onDelete: "cascade" }),
    itemId: text("item_id").references(() => items.id, {
      onDelete: "set null",
    }),
    description: text("description").notNull(), // free-text for non-catalog items
    quantity: numeric("quantity", { precision: 15, scale: 4 }).notNull(),
    uomId: text("uom_id").references(() => unitsOfMeasure.id),
    estimatedUnitPrice: numeric("estimated_unit_price", {
      precision: 15,
      scale: 4,
    }),
    estimatedTotalPrice: numeric("estimated_total_price", {
      precision: 15,
      scale: 4,
    }),
    requiredDate: timestamp("required_date"),
    notes: text("notes"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => ({
    prIdx: index("pr_items_pr_idx").on(t.prId),
  })
);

// ─── Request for Quotation (RFQ) ──────────────────────────────────────────────

export const requestForQuotations = pgTable(
  "request_for_quotations",
  {
    id: text("id").primaryKey(),
    companyId: text("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    rfqNumber: text("rfq_number").notNull(),
    title: text("title").notNull(),
    prId: text("pr_id").references(() => purchaseRequests.id, {
      onDelete: "set null",
    }),                                           // null = standalone RFQ
    createdBy: text("created_by")
      .notNull()
      .references(() => users.id),
    updatedBy: text("updated_by").references(() => users.id),
    submissionDeadline: timestamp("submission_deadline"),
    status: rfqStatusEnum("status").notNull().default("draft"),
    notes: text("notes"),
    termsAndConditions: text("terms_and_conditions"),
    approvalInstanceId: text("approval_instance_id").references(
      () => approvalInstances.id,
      { onDelete: "set null" }
    ),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => ({
    companyIdx: index("rfq_company_idx").on(t.companyId),
    companyNumberUniq: uniqueIndex("rfq_company_number_uniq").on(
      t.companyId,
      t.rfqNumber
    ),
    statusIdx: index("rfq_status_idx").on(t.companyId, t.status),
  })
);

// Which vendors are invited to this RFQ
export const rfqVendors = pgTable(
  "rfq_vendors",
  {
    id: text("id").primaryKey(),
    rfqId: text("rfq_id")
      .notNull()
      .references(() => requestForQuotations.id, { onDelete: "cascade" }),
    supplierId: text("supplier_id")
      .notNull()
      .references(() => suppliers.id),
    status: rfqVendorStatusEnum("status").notNull().default("invited"),
    invitedAt: timestamp("invited_at").notNull().defaultNow(),
    viewedAt: timestamp("viewed_at"),
    respondedAt: timestamp("responded_at"),
    notes: text("notes"),
  },
  (t) => ({
    rfqSupplierUniq: uniqueIndex("rfq_vendors_rfq_supplier_uniq").on(
      t.rfqId,
      t.supplierId
    ),
    rfqIdx: index("rfq_vendors_rfq_idx").on(t.rfqId),
    supplierIdx: index("rfq_vendors_supplier_idx").on(t.supplierId),
  })
);

// Line items on the RFQ (what we need quotes for)
export const rfqItems = pgTable(
  "rfq_items",
  {
    id: text("id").primaryKey(),
    rfqId: text("rfq_id")
      .notNull()
      .references(() => requestForQuotations.id, { onDelete: "cascade" }),
    prItemId: text("pr_item_id").references(() => purchaseRequestItems.id, {
      onDelete: "set null",
    }),
    itemId: text("item_id").references(() => items.id, {
      onDelete: "set null",
    }),
    description: text("description").notNull(),
    quantity: numeric("quantity", { precision: 15, scale: 4 }).notNull(),
    uomId: text("uom_id").references(() => unitsOfMeasure.id),
    targetPrice: numeric("target_price", { precision: 15, scale: 4 }),
    requiredDate: timestamp("required_date"),
    notes: text("notes"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => ({
    rfqIdx: index("rfq_items_rfq_idx").on(t.rfqId),
  })
);

// ─── Vendor Quotations ────────────────────────────────────────────────────────

export const vendorQuotations = pgTable(
  "vendor_quotations",
  {
    id: text("id").primaryKey(),
    rfqId: text("rfq_id")
      .notNull()
      .references(() => requestForQuotations.id, { onDelete: "cascade" }),
    supplierId: text("supplier_id")
      .notNull()
      .references(() => suppliers.id),
    quotationNumber: text("quotation_number"),  // supplier's own reference
    quotedAt: timestamp("quoted_at").notNull().defaultNow(),
    validUntil: timestamp("valid_until"),
    paymentTermsId: text("payment_terms_id").references(() => paymentTerms.id, {
      onDelete: "set null",
    }),
    paymentTerms: text("payment_terms"),
    deliveryDays: integer("delivery_days"),
    deliveryTerms: text("delivery_terms"),      // FOB, CIF, EXW
    subtotal: numeric("subtotal", { precision: 15, scale: 4 }).notNull().default("0"),
    taxAmount: numeric("tax_amount", { precision: 15, scale: 4 }).notNull().default("0"),
    discountAmount: numeric("discount_amount", { precision: 15, scale: 4 }).notNull().default("0"),
    totalAmount: numeric("total_amount", { precision: 15, scale: 4 }).notNull().default("0"),
    status: quotationStatusEnum("status").notNull().default("received"),
    notes: text("notes"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => ({
    rfqIdx: index("vendor_quotations_rfq_idx").on(t.rfqId),
    supplierIdx: index("vendor_quotations_supplier_idx").on(t.supplierId),
    rfqSupplierUniq: uniqueIndex("vendor_quotations_rfq_supplier_uniq").on(
      t.rfqId,
      t.supplierId
    ),
  })
);

export const vendorQuotationItems = pgTable(
  "vendor_quotation_items",
  {
    id: text("id").primaryKey(),
    quotationId: text("quotation_id")
      .notNull()
      .references(() => vendorQuotations.id, { onDelete: "cascade" }),
    rfqItemId: text("rfq_item_id").references(() => rfqItems.id, {
      onDelete: "set null",
    }),
    itemId: text("item_id").references(() => items.id, { onDelete: "set null" }),
    description: text("description").notNull(),
    quantity: numeric("quantity", { precision: 15, scale: 4 }).notNull(),
    uomId: text("uom_id").references(() => unitsOfMeasure.id),
    unitPrice: numeric("unit_price", { precision: 15, scale: 4 }).notNull(),
    discountPercent: numeric("discount_percent", { precision: 8, scale: 4 }).default("0"),
    discountAmount: numeric("discount_amount", { precision: 15, scale: 4 }).default("0"),
    taxRateId: text("tax_rate_id").references(() => taxRates.id),
    taxGroupId: text("tax_group_id").references(() => taxGroups.id),
    taxAmount: numeric("tax_amount", { precision: 15, scale: 4 }).default("0"),
    totalAmount: numeric("total_amount", { precision: 15, scale: 4 }).notNull(),
    deliveryDays: integer("delivery_days"),
    notes: text("notes"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => ({
    quotationIdx: index("vq_items_quotation_idx").on(t.quotationId),
  })
);

// ─── Purchase Orders (PO) ─────────────────────────────────────────────────────

export const purchaseOrders = pgTable(
  "purchase_orders",
  {
    id: text("id").primaryKey(),
    companyId: text("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    poNumber: text("po_number").notNull(),
    supplierId: text("supplier_id")
      .notNull()
      .references(() => suppliers.id),
    quotationId: text("quotation_id").references(() => vendorQuotations.id, {
      onDelete: "set null",
    }),
    prId: text("pr_id").references(() => purchaseRequests.id, {
      onDelete: "set null",
    }),
    orderDate: timestamp("order_date").notNull().defaultNow(),
    expectedDeliveryDate: timestamp("expected_delivery_date"),
    warehouseId: text("warehouse_id").references(() => warehouses.id),
    billingAddress: text("billing_address"),
    shippingAddress: text("shipping_address"),
    paymentTermsId: text("payment_terms_id").references(() => paymentTerms.id, {
      onDelete: "set null",
    }),
    paymentTerms: text("payment_terms"),
    deliveryTerms: text("delivery_terms"),
    status: poStatusEnum("status").notNull().default("draft"),
    // Totals
    subtotal: numeric("subtotal", { precision: 15, scale: 4 }).notNull().default("0"),
    taxAmount: numeric("tax_amount", { precision: 15, scale: 4 }).notNull().default("0"),
    discountAmount: numeric("discount_amount", { precision: 15, scale: 4 }).notNull().default("0"),
    shippingAmount: numeric("shipping_amount", { precision: 15, scale: 4 }).notNull().default("0"),
    totalAmount: numeric("total_amount", { precision: 15, scale: 4 }).notNull().default("0"),
    // 3-way match tracking counters
    receivedAmount: numeric("received_amount", { precision: 15, scale: 4 }).notNull().default("0"),
    invoicedAmount: numeric("invoiced_amount", { precision: 15, scale: 4 }).notNull().default("0"),
    // Approval
    approvalInstanceId: text("approval_instance_id").references(
      () => approvalInstances.id,
      { onDelete: "set null" }
    ),
    // Lifecycle timestamps
    sentAt: timestamp("sent_at"),
    acknowledgedAt: timestamp("acknowledged_at"),
    cancelledAt: timestamp("cancelled_at"),
    cancelReason: text("cancel_reason"),
    notes: text("notes"),
    termsAndConditions: text("terms_and_conditions"),
    customFields: jsonb("custom_fields"),
    createdBy: text("created_by")
      .notNull()
      .references(() => users.id),
    updatedBy: text("updated_by").references(() => users.id),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => ({
    companyIdx: index("po_company_idx").on(t.companyId),
    companyNumberUniq: uniqueIndex("po_company_number_uniq").on(
      t.companyId,
      t.poNumber
    ),
    supplierIdx: index("po_supplier_idx").on(t.supplierId),
    companySupplierIdx: index("po_company_supplier_idx").on(
      t.companyId,
      t.supplierId
    ),
    statusIdx: index("po_status_idx").on(t.companyId, t.status),
    orderDateIdx: index("po_order_date_idx").on(t.companyId, t.orderDate),
  })
);

export const purchaseOrderItems = pgTable(
  "purchase_order_items",
  {
    id: text("id").primaryKey(),
    poId: text("po_id")
      .notNull()
      .references(() => purchaseOrders.id, { onDelete: "cascade" }),
    prItemId: text("pr_item_id").references(() => purchaseRequestItems.id, {
      onDelete: "set null",
    }),
    quotationItemId: text("quotation_item_id").references(
      () => vendorQuotationItems.id,
      { onDelete: "set null" }
    ),
    itemId: text("item_id").references(() => items.id, { onDelete: "set null" }),
    description: text("description").notNull(),
    quantity: numeric("quantity", { precision: 15, scale: 4 }).notNull(),
    receivedQuantity: numeric("received_quantity", { precision: 15, scale: 4 }).notNull().default("0"),
    invoicedQuantity: numeric("invoiced_quantity", { precision: 15, scale: 4 }).notNull().default("0"),
    uomId: text("uom_id").references(() => unitsOfMeasure.id),
    unitPrice: numeric("unit_price", { precision: 15, scale: 4 }).notNull(),
    discountPercent: numeric("discount_percent", { precision: 8, scale: 4 }).default("0"),
    discountAmount: numeric("discount_amount", { precision: 15, scale: 4 }).default("0"),
    taxRateId: text("tax_rate_id").references(() => taxRates.id),
    taxGroupId: text("tax_group_id").references(() => taxGroups.id),
    taxAmount: numeric("tax_amount", { precision: 15, scale: 4 }).default("0"),
    totalAmount: numeric("total_amount", { precision: 15, scale: 4 }).notNull(),
    expectedDeliveryDate: timestamp("expected_delivery_date"),
    notes: text("notes"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => ({
    poIdx: index("po_items_po_idx").on(t.poId),
  })
);

// PO amendments — version history when a sent PO needs modification
export const poAmendments = pgTable(
  "po_amendments",
  {
    id: text("id").primaryKey(),
    poId: text("po_id")
      .notNull()
      .references(() => purchaseOrders.id, { onDelete: "cascade" }),
    amendmentNumber: integer("amendment_number").notNull(),
    reason: text("reason").notNull(),
    changes: jsonb("changes").notNull(),         // JSON snapshot of what changed
    status: text("status").notNull().default("pending"), // pending | approved | rejected
    requestedBy: text("requested_by")
      .notNull()
      .references(() => users.id),
    approvedBy: text("approved_by").references(() => users.id),
    approvedAt: timestamp("approved_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => ({
    poIdx: index("po_amendments_po_idx").on(t.poId),
    poAmendUniq: uniqueIndex("po_amendments_po_num_uniq").on(
      t.poId,
      t.amendmentNumber
    ),
  })
);

// ─── Goods Receipt Notes (GRN) ────────────────────────────────────────────────

export const goodsReceiptNotes = pgTable(
  "goods_receipt_notes",
  {
    id: text("id").primaryKey(),
    companyId: text("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    grnNumber: text("grn_number").notNull(),
    poId: text("po_id")
      .notNull()
      .references(() => purchaseOrders.id),
    supplierId: text("supplier_id")
      .notNull()
      .references(() => suppliers.id),
    warehouseId: text("warehouse_id")
      .notNull()
      .references(() => warehouses.id),
    receivedBy: text("received_by")
      .notNull()
      .references(() => users.id),
    receivedDate: timestamp("received_date").notNull().defaultNow(),
    supplierDeliveryNote: text("supplier_delivery_note"), // DC number
    vehicleNumber: text("vehicle_number"),
    status: grnStatusEnum("status").notNull().default("draft"),
    notes: text("notes"),
    updatedBy: text("updated_by").references(() => users.id),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => ({
    companyIdx: index("grn_company_idx").on(t.companyId),
    companyNumberUniq: uniqueIndex("grn_company_number_uniq").on(
      t.companyId,
      t.grnNumber
    ),
    poIdx: index("grn_po_idx").on(t.poId),
    companySupplierIdx: index("grn_company_supplier_idx").on(
      t.companyId,
      t.supplierId
    ),
    receivedDateIdx: index("grn_received_date_idx").on(t.companyId, t.receivedDate),
  })
);

export const grnItems = pgTable(
  "grn_items",
  {
    id: text("id").primaryKey(),
    grnId: text("grn_id")
      .notNull()
      .references(() => goodsReceiptNotes.id, { onDelete: "cascade" }),
    poItemId: text("po_item_id")
      .notNull()
      .references(() => purchaseOrderItems.id),
    itemId: text("item_id").references(() => items.id, { onDelete: "set null" }),
    orderedQuantity: numeric("ordered_quantity", { precision: 15, scale: 4 }).notNull(),
    receivedQuantity: numeric("received_quantity", { precision: 15, scale: 4 }).notNull(),
    acceptedQuantity: numeric("accepted_quantity", { precision: 15, scale: 4 }).notNull(),
    rejectedQuantity: numeric("rejected_quantity", { precision: 15, scale: 4 }).notNull().default("0"),
    rejectionReason: text("rejection_reason"),
    batchNumber: text("batch_number"),
    serialNumbers: jsonb("serial_numbers"),      // JSON array
    expiryDate: timestamp("expiry_date"),
    notes: text("notes"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => ({
    grnIdx: index("grn_items_grn_idx").on(t.grnId),
    poItemIdx: index("grn_items_po_item_idx").on(t.poItemId),
  })
);

// ─── Purchase Invoices ────────────────────────────────────────────────────────

export const purchaseInvoices = pgTable(
  "purchase_invoices",
  {
    id: text("id").primaryKey(),
    companyId: text("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    invoiceNumber: text("invoice_number").notNull(),       // internal number
    supplierInvoiceNumber: text("supplier_invoice_number"), // supplier's own number
    supplierId: text("supplier_id")
      .notNull()
      .references(() => suppliers.id),
    poId: text("po_id").references(() => purchaseOrders.id, {
      onDelete: "set null",
    }),
    grnId: text("grn_id").references(() => goodsReceiptNotes.id, {
      onDelete: "set null",
    }),
    invoiceDate: timestamp("invoice_date").notNull().defaultNow(),
    dueDate: timestamp("due_date"),
    status: invoiceStatusEnum("status").notNull().default("draft"),
    // Totals
    subtotal: numeric("subtotal", { precision: 15, scale: 4 }).notNull().default("0"),
    taxAmount: numeric("tax_amount", { precision: 15, scale: 4 }).notNull().default("0"),
    discountAmount: numeric("discount_amount", { precision: 15, scale: 4 }).notNull().default("0"),
    totalAmount: numeric("total_amount", { precision: 15, scale: 4 }).notNull().default("0"),
    paidAmount: numeric("paid_amount", { precision: 15, scale: 4 }).notNull().default("0"),
    balanceAmount: numeric("balance_amount", { precision: 15, scale: 4 }).notNull().default("0"),
    // 3-way match
    isMatchedWithPo: boolean("is_matched_with_po").notNull().default(false),
    isMatchedWithGrn: boolean("is_matched_with_grn").notNull().default(false),
    matchDiscrepancyNotes: text("match_discrepancy_notes"),
    // Approval & Accounting
    approvalInstanceId: text("approval_instance_id").references(
      () => approvalInstances.id,
      { onDelete: "set null" }
    ),
    voucherId: text("voucher_id").references(() => vouchers.id, {
      onDelete: "set null",
    }),
    notes: text("notes"),
    createdBy: text("created_by")
      .notNull()
      .references(() => users.id),
    updatedBy: text("updated_by").references(() => users.id),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => ({
    companyIdx: index("inv_company_idx").on(t.companyId),
    companyNumberUniq: uniqueIndex("inv_company_number_uniq").on(
      t.companyId,
      t.invoiceNumber
    ),
    supplierIdx: index("inv_supplier_idx").on(t.supplierId),
    companySupplierIdx: index("inv_company_supplier_idx").on(
      t.companyId,
      t.supplierId
    ),
    statusIdx: index("inv_status_idx").on(t.companyId, t.status),
    dueDateIdx: index("inv_due_date_idx").on(t.companyId, t.dueDate),
  })
);

export const purchaseInvoiceItems = pgTable(
  "purchase_invoice_items",
  {
    id: text("id").primaryKey(),
    invoiceId: text("invoice_id")
      .notNull()
      .references(() => purchaseInvoices.id, { onDelete: "cascade" }),
    poItemId: text("po_item_id").references(() => purchaseOrderItems.id, {
      onDelete: "set null",
    }),
    grnItemId: text("grn_item_id").references(() => grnItems.id, {
      onDelete: "set null",
    }),
    itemId: text("item_id").references(() => items.id, { onDelete: "set null" }),
    description: text("description").notNull(),
    quantity: numeric("quantity", { precision: 15, scale: 4 }).notNull(),
    uomId: text("uom_id").references(() => unitsOfMeasure.id),
    unitPrice: numeric("unit_price", { precision: 15, scale: 4 }).notNull(),
    discountAmount: numeric("discount_amount", { precision: 15, scale: 4 }).default("0"),
    taxRateId: text("tax_rate_id").references(() => taxRates.id),
    taxGroupId: text("tax_group_id").references(() => taxGroups.id),
    taxAmount: numeric("tax_amount", { precision: 15, scale: 4 }).default("0"),
    totalAmount: numeric("total_amount", { precision: 15, scale: 4 }).notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => ({
    invoiceIdx: index("inv_items_invoice_idx").on(t.invoiceId),
  })
);

// ─── Payments ─────────────────────────────────────────────────────────────────

export const payments = pgTable(
  "payments",
  {
    id: text("id").primaryKey(),
    companyId: text("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    paymentNumber: text("payment_number").notNull(),
    invoiceId: text("invoice_id")
      .notNull()
      .references(() => purchaseInvoices.id),
    supplierId: text("supplier_id")
      .notNull()
      .references(() => suppliers.id),
    paymentDate: timestamp("payment_date").notNull().defaultNow(),
    amount: numeric("amount", { precision: 15, scale: 4 }).notNull(),
    paymentMethod: paymentMethodEnum("payment_method").notNull().default("bank_transfer"),
    referenceNumber: text("reference_number"), // cheque no. / bank transaction ref
    bankAccountId: text("bank_account_id").references(() => bankAccounts.id, {
      onDelete: "set null",
    }),
    bankAccount: text("bank_account"),
    voucherId: text("voucher_id").references(() => vouchers.id, {
      onDelete: "set null",
    }),
    status: paymentStatusEnum("status").notNull().default("pending"),
    notes: text("notes"),
    createdBy: text("created_by")
      .notNull()
      .references(() => users.id),
    updatedBy: text("updated_by").references(() => users.id),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => ({
    companyIdx: index("payments_company_idx").on(t.companyId),
    companyNumberUniq: uniqueIndex("payments_company_number_uniq").on(
      t.companyId,
      t.paymentNumber
    ),
    invoiceIdx: index("payments_invoice_idx").on(t.invoiceId),
    supplierIdx: index("payments_supplier_idx").on(t.supplierId),
    companySupplierIdx: index("payments_company_supplier_idx").on(
      t.companyId,
      t.supplierId
    ),
    statusIdx: index("payments_status_idx").on(t.companyId, t.status),
  })
);

// ─── Purchase Returns / Debit Notes ───────────────────────────────────────────

export const purchaseReturns = pgTable(
  "purchase_returns",
  {
    id: text("id").primaryKey(),
    companyId: text("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    returnNumber: text("return_number").notNull(), // RET-2024-25-00001
    debitNoteNumber: text("debit_note_number"),
    supplierId: text("supplier_id")
      .notNull()
      .references(() => suppliers.id),
    poId: text("po_id").references(() => purchaseOrders.id, {
      onDelete: "set null",
    }),
    grnId: text("grn_id").references(() => goodsReceiptNotes.id, {
      onDelete: "set null",
    }),
    invoiceId: text("invoice_id").references(() => purchaseInvoices.id, {
      onDelete: "set null",
    }),
    warehouseId: text("warehouse_id").references(() => warehouses.id),
    returnDate: timestamp("return_date").notNull().defaultNow(),
    reason: text("reason").notNull(),
    status: returnStatusEnum("status").notNull().default("draft"),
    subtotal: numeric("subtotal", { precision: 15, scale: 4 }).notNull().default("0"),
    taxAmount: numeric("tax_amount", { precision: 15, scale: 4 }).notNull().default("0"),
    totalAmount: numeric("total_amount", { precision: 15, scale: 4 }).notNull().default("0"),
    approvalInstanceId: text("approval_instance_id").references(
      () => approvalInstances.id,
      { onDelete: "set null" }
    ),
    voucherId: text("voucher_id").references(() => vouchers.id, {
      onDelete: "set null",
    }),
    notes: text("notes"),
    createdBy: text("created_by")
      .notNull()
      .references(() => users.id),
    updatedBy: text("updated_by").references(() => users.id),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => ({
    companyIdx: index("returns_company_idx").on(t.companyId),
    companyNumberUniq: uniqueIndex("returns_company_number_uniq").on(
      t.companyId,
      t.returnNumber
    ),
    companySupplierIdx: index("returns_company_supplier_idx").on(
      t.companyId,
      t.supplierId
    ),
    statusIdx: index("returns_status_idx").on(t.companyId, t.status),
  })
);

export const purchaseReturnItems = pgTable(
  "purchase_return_items",
  {
    id: text("id").primaryKey(),
    returnId: text("return_id")
      .notNull()
      .references(() => purchaseReturns.id, { onDelete: "cascade" }),
    grnItemId: text("grn_item_id").references(() => grnItems.id, {
      onDelete: "set null",
    }),
    poItemId: text("po_item_id").references(() => purchaseOrderItems.id, {
      onDelete: "set null",
    }),
    itemId: text("item_id").references(() => items.id, { onDelete: "set null" }),
    description: text("description").notNull(),
    quantity: numeric("quantity", { precision: 15, scale: 4 }).notNull(),
    uomId: text("uom_id").references(() => unitsOfMeasure.id),
    unitPrice: numeric("unit_price", { precision: 15, scale: 4 }).notNull(),
    taxRateId: text("tax_rate_id").references(() => taxRates.id),
    taxGroupId: text("tax_group_id").references(() => taxGroups.id),
    taxAmount: numeric("tax_amount", { precision: 15, scale: 4 }).default("0"),
    totalAmount: numeric("total_amount", { precision: 15, scale: 4 }).notNull(),
    reason: text("reason"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => ({
    returnIdx: index("return_items_return_idx").on(t.returnId),
  })
);
