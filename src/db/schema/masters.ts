/**
 * masters.ts — Master data layer
 * UOM, Taxes, Warehouses, Item Categories, Items, Suppliers.
 */

import { sql } from "drizzle-orm";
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
import { users } from "./auth";
import { ledgerAccounts } from "./accounting";

// ─── Enums ────────────────────────────────────────────────────────────────────

export const uomTypeEnum = pgEnum("uom_type", [
  "weight",
  "volume",
  "length",
  "quantity",
  "time",
  "other",
]);

export const taxTypeEnum = pgEnum("tax_type", ["percentage", "fixed"]);

export const itemTypeEnum = pgEnum("item_type", [
  "product",
  "service",
  "asset",
]);

export const supplierStatusEnum = pgEnum("supplier_status", [
  "active",
  "inactive",
  "blacklisted",
]);

export const addressTypeEnum = pgEnum("address_type", [
  "billing",
  "shipping",
  "both",
]);

// ─── Units of Measure ─────────────────────────────────────────────────────────

export const unitsOfMeasure = pgTable(
  "units_of_measure",
  {
    id: text("id").primaryKey(),
    companyId: text("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    name: text("name").notNull(),               // Kilogram, Piece, Litre
    abbreviation: text("abbreviation").notNull(), // KG, PCS, LTR
    type: uomTypeEnum("type").notNull().default("quantity"),
    isSystem: boolean("is_system").notNull().default(false), // seeded system default
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
    deletedAt: timestamp("deleted_at"),
  },
  (t) => ({
    companyIdx: index("uom_company_idx").on(t.companyId),
    companyAbbrevUniq: uniqueIndex("uom_company_abbrev_uniq")
      .on(t.companyId, t.abbreviation)
      .where(sql`${t.deletedAt} IS NULL`),
  })
);

// UOM conversion factors (e.g. 1 BOX = 12 PCS)
export const uomConversions = pgTable(
  "uom_conversions",
  {
    id: text("id").primaryKey(),
    companyId: text("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    fromUomId: text("from_uom_id")
      .notNull()
      .references(() => unitsOfMeasure.id),
    toUomId: text("to_uom_id")
      .notNull()
      .references(() => unitsOfMeasure.id),
    conversionFactor: numeric("conversion_factor", {
      precision: 20,
      scale: 8,
    }).notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => ({
    fromToUniq: uniqueIndex("uom_conversions_from_to_uniq").on(
      t.companyId,
      t.fromUomId,
      t.toUomId
    ),
  })
);

// ─── Tax Rates ────────────────────────────────────────────────────────────────

export const taxRates = pgTable(
  "tax_rates",
  {
    id: text("id").primaryKey(),
    companyId: text("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    name: text("name").notNull(),               // 'CGST 9%', 'VAT 5%'
    code: text("code").notNull(),               // 'CGST9', 'VAT5'
    rate: numeric("rate", { precision: 8, scale: 4 }).notNull(),
    type: taxTypeEnum("type").notNull().default("percentage"),
    inputTaxAccountId: text("input_tax_account_id").references(
      (): AnyPgColumn => ledgerAccounts.id,
      { onDelete: "set null" }
    ),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
    deletedAt: timestamp("deleted_at"),
  },
  (t) => ({
    companyIdx: index("tax_rates_company_idx").on(t.companyId),
    companyCodeUniq: uniqueIndex("tax_rates_company_code_uniq")
      .on(t.companyId, t.code)
      .where(sql`${t.deletedAt} IS NULL`),
  })
);

// Tax groups combine multiple rates (e.g. CGST 9% + SGST 9% = GST 18%)
export const taxGroups = pgTable(
  "tax_groups",
  {
    id: text("id").primaryKey(),
    companyId: text("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    name: text("name").notNull(),               // 'GST 18% (CGST+SGST)'
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    deletedAt: timestamp("deleted_at"),
  },
  (t) => ({
    companyIdx: index("tax_groups_company_idx").on(t.companyId),
  })
);

export const taxGroupRates = pgTable(
  "tax_group_rates",
  {
    id: text("id").primaryKey(),
    taxGroupId: text("tax_group_id")
      .notNull()
      .references(() => taxGroups.id, { onDelete: "cascade" }),
    taxRateId: text("tax_rate_id")
      .notNull()
      .references(() => taxRates.id, { onDelete: "cascade" }),
  },
  (t) => ({
    groupRateUniq: uniqueIndex("tax_group_rates_uniq").on(
      t.taxGroupId,
      t.taxRateId
    ),
  })
);

// ─── Warehouses / Delivery Locations ─────────────────────────────────────────

export const warehouses = pgTable(
  "warehouses",
  {
    id: text("id").primaryKey(),
    companyId: text("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    code: text("code").notNull(),
    addressLine1: text("address_line1"),
    addressLine2: text("address_line2"),
    city: text("city"),
    state: text("state"),
    country: text("country"),
    postalCode: text("postal_code"),
    contactPerson: text("contact_person"),
    contactPhone: text("contact_phone"),
    isDefault: boolean("is_default").notNull().default(false),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
    deletedAt: timestamp("deleted_at"),
  },
  (t) => ({
    companyIdx: index("warehouses_company_idx").on(t.companyId),
    companyCodeUniq: uniqueIndex("warehouses_company_code_uniq")
      .on(t.companyId, t.code)
      .where(sql`${t.deletedAt} IS NULL`),
  })
);

// ─── Item Categories (hierarchical tree) ─────────────────────────────────────

export const itemCategories = pgTable(
  "item_categories",
  {
    id: text("id").primaryKey(),
    companyId: text("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    code: text("code"),
    // Self-referential FK for tree structure
    parentId: text("parent_id").references(
      (): AnyPgColumn => itemCategories.id,
      { onDelete: "set null" }
    ),
    description: text("description"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
    deletedAt: timestamp("deleted_at"),
  },
  (t) => ({
    companyIdx: index("item_categories_company_idx").on(t.companyId),
    parentIdx: index("item_categories_parent_idx").on(t.parentId),
  })
);

// ─── Items (Product / Service / Asset master) ─────────────────────────────────

export const items = pgTable(
  "items",
  {
    id: text("id").primaryKey(),
    companyId: text("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    code: text("code").notNull(),
    name: text("name").notNull(),
    description: text("description"),
    type: itemTypeEnum("type").notNull().default("product"),
    categoryId: text("category_id").references(() => itemCategories.id, {
      onDelete: "set null",
    }),
    uomId: text("uom_id").references(() => unitsOfMeasure.id),
    // Tax — either a single rate or a group
    taxRateId: text("tax_rate_id").references(() => taxRates.id),
    taxGroupId: text("tax_group_id").references(() => taxGroups.id),
    purchaseAccountId: text("purchase_account_id").references(
      (): AnyPgColumn => ledgerAccounts.id,
      { onDelete: "set null" }
    ),
    // Pricing reference
    lastPurchasePrice: numeric("last_purchase_price", {
      precision: 15,
      scale: 4,
    }),
    standardPrice: numeric("standard_price", { precision: 15, scale: 4 }),
    minOrderQuantity: numeric("min_order_quantity", {
      precision: 15,
      scale: 4,
    }),
    leadTimeDays: integer("lead_time_days"),
    // Compliance
    hsnCode: text("hsn_code"),                 // HSN / SAC for India GST
    barcode: text("barcode"),
    // Meta
    customFields: jsonb("custom_fields"),
    isActive: boolean("is_active").notNull().default(true),
    createdBy: text("created_by").references(() => users.id),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
    deletedAt: timestamp("deleted_at"),        // soft delete
  },
  (t) => ({
    companyIdx: index("items_company_idx").on(t.companyId),
    companyCodeUniq: uniqueIndex("items_company_code_uniq")
      .on(t.companyId, t.code)
      .where(sql`${t.deletedAt} IS NULL`),
    categoryIdx: index("items_category_idx").on(t.categoryId),
    typeIdx: index("items_type_idx").on(t.companyId, t.type),
  })
);

// ─── Suppliers (Vendor master) ────────────────────────────────────────────────

export const suppliers = pgTable(
  "suppliers",
  {
    id: text("id").primaryKey(),
    companyId: text("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    code: text("code").notNull(),
    name: text("name").notNull(),
    email: text("email"),
    phone: text("phone"),
    website: text("website"),
    taxNumber: text("tax_number"),             // GST / VAT / PAN
    paymentTermsId: text("payment_terms_id").references(() => paymentTerms.id, {
      onDelete: "set null",
    }),
    payableAccountId: text("payable_account_id").references(
      (): AnyPgColumn => ledgerAccounts.id,
      { onDelete: "set null" }
    ),
    paymentTerms: text("payment_terms").default("NET30"), // fallback / display label
    creditLimit: numeric("credit_limit", { precision: 15, scale: 2 }),
    rating: integer("rating").default(0),     // 1-5 stars (auto-calculated)
    status: supplierStatusEnum("status").notNull().default("active"),
    blacklistReason: text("blacklist_reason"),
    notes: text("notes"),
    customFields: jsonb("custom_fields"),
    createdBy: text("created_by").references(() => users.id),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
    deletedAt: timestamp("deleted_at"),       // soft delete
  },
  (t) => ({
    companyIdx: index("suppliers_company_idx").on(t.companyId),
    companyCodeUniq: uniqueIndex("suppliers_company_code_uniq")
      .on(t.companyId, t.code)
      .where(sql`${t.deletedAt} IS NULL`),
    statusIdx: index("suppliers_status_idx").on(t.companyId, t.status),
  })
);

// Supplier contact persons
export const supplierContacts = pgTable(
  "supplier_contacts",
  {
    id: text("id").primaryKey(),
    supplierId: text("supplier_id")
      .notNull()
      .references(() => suppliers.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    email: text("email"),
    phone: text("phone"),
    designation: text("designation"),
    department: text("department"),
    isPrimary: boolean("is_primary").notNull().default(false),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => ({
    supplierIdx: index("supplier_contacts_supplier_idx").on(t.supplierId),
  })
);

// Supplier billing / shipping addresses
export const supplierAddresses = pgTable(
  "supplier_addresses",
  {
    id: text("id").primaryKey(),
    supplierId: text("supplier_id")
      .notNull()
      .references(() => suppliers.id, { onDelete: "cascade" }),
    type: addressTypeEnum("type").notNull().default("both"),
    addressLine1: text("address_line1").notNull(),
    addressLine2: text("address_line2"),
    city: text("city"),
    state: text("state"),
    country: text("country"),
    postalCode: text("postal_code"),
    isDefault: boolean("is_default").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => ({
    supplierIdx: index("supplier_addresses_supplier_idx").on(t.supplierId),
  })
);

// Which items a supplier can supply, with their pricing & lead times
export const supplierItems = pgTable(
  "supplier_items",
  {
    id: text("id").primaryKey(),
    supplierId: text("supplier_id")
      .notNull()
      .references(() => suppliers.id, { onDelete: "cascade" }),
    itemId: text("item_id")
      .notNull()
      .references(() => items.id, { onDelete: "cascade" }),
    supplierItemCode: text("supplier_item_code"), // supplier's own part number
    supplierItemName: text("supplier_item_name"), // supplier's name for item
    lastPrice: numeric("last_price", { precision: 15, scale: 4 }),
    minOrderQuantity: numeric("min_order_quantity", {
      precision: 15,
      scale: 4,
    }),
    leadTimeDays: integer("lead_time_days"),
    isPreferred: boolean("is_preferred").notNull().default(false),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => ({
    supplierItemUniq: uniqueIndex("supplier_items_uniq").on(
      t.supplierId,
      t.itemId
    ),
    itemIdx: index("supplier_items_item_idx").on(t.itemId),
    preferredIdx: index("supplier_items_preferred_idx").on(
      t.itemId,
      t.isPreferred
    ),
  })
);

// ─── Payment Terms Master ─────────────────────────────────────────────────────

export const paymentTerms = pgTable(
  "payment_terms",
  {
    id: text("id").primaryKey(),
    companyId: text("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    code: text("code").notNull(),               // 'NET30', 'NET60', 'COD'
    name: text("name").notNull(),               // 'Net 30 Days'
    days: integer("days").notNull().default(0), // 0 for COD/immediate, 30 for NET30
    description: text("description"),
    isDefault: boolean("is_default").notNull().default(false),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
    deletedAt: timestamp("deleted_at"),
  },
  (t) => ({
    companyIdx: index("payment_terms_company_idx").on(t.companyId),
    companyCodeUniq: uniqueIndex("payment_terms_company_code_uniq")
      .on(t.companyId, t.code)
      .where(sql`${t.deletedAt} IS NULL`),
  })
);

// ─── Departments, Cost Centers & Budgets ──────────────────────────────────────

export const departments = pgTable(
  "departments",
  {
    id: text("id").primaryKey(),
    companyId: text("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    code: text("code").notNull(),
    name: text("name").notNull(),
    headUserId: text("head_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
    deletedAt: timestamp("deleted_at"),
  },
  (t) => ({
    companyIdx: index("departments_company_idx").on(t.companyId),
    companyCodeUniq: uniqueIndex("departments_company_code_uniq")
      .on(t.companyId, t.code)
      .where(sql`${t.deletedAt} IS NULL`),
  })
);

export const costCenters = pgTable(
  "cost_centers",
  {
    id: text("id").primaryKey(),
    companyId: text("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    code: text("code").notNull(),
    name: text("name").notNull(),
    departmentId: text("department_id").references(() => departments.id, {
      onDelete: "set null",
    }),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
    deletedAt: timestamp("deleted_at"),
  },
  (t) => ({
    companyIdx: index("cost_centers_company_idx").on(t.companyId),
    companyCodeUniq: uniqueIndex("cost_centers_company_code_uniq")
      .on(t.companyId, t.code)
      .where(sql`${t.deletedAt} IS NULL`),
  })
);

export const budgets = pgTable(
  "budgets",
  {
    id: text("id").primaryKey(),
    companyId: text("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    departmentId: text("department_id").references(() => departments.id, {
      onDelete: "set null",
    }),
    costCenterId: text("cost_center_id").references(() => costCenters.id, {
      onDelete: "set null",
    }),
    financialYear: text("financial_year").notNull(), // '2024-25'
    allocatedAmount: numeric("allocated_amount", { precision: 15, scale: 4 })
      .notNull()
      .default("0"),
    committedAmount: numeric("committed_amount", { precision: 15, scale: 4 })
      .notNull()
      .default("0"),                              // reserved by approved PRs/POs
    spentAmount: numeric("spent_amount", { precision: 15, scale: 4 })
      .notNull()
      .default("0"),                              // invoiced/paid
    isActive: boolean("is_active").notNull().default(true),
    createdBy: text("created_by").references(() => users.id),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => ({
    companyFyIdx: index("budgets_company_fy_idx").on(
      t.companyId,
      t.financialYear
    ),
  })
);
