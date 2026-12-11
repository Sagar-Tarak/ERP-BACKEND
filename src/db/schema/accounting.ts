/**
 * accounting.ts — Chart of Accounts, Bank Accounts, Company Accounting Settings,
 * Financial Years/Periods, Vouchers & Append-Only General Ledger.
 */

import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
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
import { costCenters, departments } from "./masters";

// ─── Enums ────────────────────────────────────────────────────────────────────

export const accountNatureEnum = pgEnum("account_nature", [
  "asset",
  "liability",
  "equity",
  "income",
  "expense",
]);

export const balanceTypeEnum = pgEnum("balance_type", ["debit", "credit"]);

export const voucherTypeEnum = pgEnum("voucher_type", [
  "purchase", // PUV
  "payment", // PV
  "debit_note", // DN
  "journal", // JV
  "contra", // CV
  "receipt", // RV
]);

export const voucherStatusEnum = pgEnum("voucher_status", [
  "draft",
  "posted",
  "cancelled",
]);

export const partyTypeEnum = pgEnum("party_type", [
  "supplier",
  "customer",
  "employee",
  "other",
]);

// ─── Account Groups (Chart of Accounts Hierarchy) ─────────────────────────────

export const accountGroups = pgTable(
  "account_groups",
  {
    id: text("id").primaryKey(),
    companyId: text("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    code: text("code").notNull(),
    name: text("name").notNull(),
    nature: accountNatureEnum("nature").notNull(),
    parentId: text("parent_id").references(
      (): AnyPgColumn => accountGroups.id,
      { onDelete: "set null" },
    ),
    isSystem: boolean("is_system").notNull().default(false),
    description: text("description"),
    isActive: boolean("is_active").notNull().default(true),
    createdBy: text("created_by").references(() => users.id),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
    deletedAt: timestamp("deleted_at"),
  },
  (t) => ({
    companyIdx: index("account_groups_company_idx").on(t.companyId),
    companyCodeUniq: uniqueIndex("account_groups_company_code_uniq")
      .on(t.companyId, t.code)
      .where(sql`${t.deletedAt} IS NULL`),
    parentIdx: index("account_groups_parent_idx").on(t.parentId),
  }),
);

// ─── Ledger Accounts (Postable GL Accounts) ───────────────────────────────────

export const ledgerAccounts = pgTable(
  "ledger_accounts",
  {
    id: text("id").primaryKey(),
    companyId: text("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    code: text("code").notNull(),
    name: text("name").notNull(),
    groupId: text("group_id")
      .notNull()
      .references(() => accountGroups.id),
    nature: accountNatureEnum("nature").notNull(),
    isSystem: boolean("is_system").notNull().default(false),
    openingBalance: numeric("opening_balance", { precision: 15, scale: 4 })
      .notNull()
      .default("0"),
    openingBalanceType: balanceTypeEnum("opening_balance_type")
      .notNull()
      .default("debit"),
    description: text("description"),
    isActive: boolean("is_active").notNull().default(true),
    createdBy: text("created_by").references(() => users.id),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
    deletedAt: timestamp("deleted_at"),
  },
  (t) => ({
    companyIdx: index("ledger_accounts_company_idx").on(t.companyId),
    companyCodeUniq: uniqueIndex("ledger_accounts_company_code_uniq")
      .on(t.companyId, t.code)
      .where(sql`${t.deletedAt} IS NULL`),
    groupIdx: index("ledger_accounts_group_idx").on(t.groupId),
  }),
);

// ─── Bank Accounts ────────────────────────────────────────────────────────────

export const bankAccounts = pgTable(
  "bank_accounts",
  {
    id: text("id").primaryKey(),
    companyId: text("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    code: text("code").notNull(),
    accountName: text("account_name").notNull(),
    bankName: text("bank_name").notNull(),
    accountNumber: text("account_number").notNull(),
    ifscCode: text("ifsc_code"),
    swiftCode: text("swift_code"),
    branch: text("branch"),
    ledgerAccountId: text("ledger_account_id")
      .notNull()
      .references(() => ledgerAccounts.id),
    isDefault: boolean("is_default").notNull().default(false),
    isActive: boolean("is_active").notNull().default(true),
    createdBy: text("created_by").references(() => users.id),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
    deletedAt: timestamp("deleted_at"),
  },
  (t) => ({
    companyIdx: index("bank_accounts_company_idx").on(t.companyId),
    companyCodeUniq: uniqueIndex("bank_accounts_company_code_uniq")
      .on(t.companyId, t.code)
      .where(sql`${t.deletedAt} IS NULL`),
  }),
);

// ─── Company Accounting Settings (Default Accounts Defined in Company Settings)

export const companyAccountingSettings = pgTable(
  "company_accounting_settings",
  {
    id: text("id").primaryKey(),
    companyId: text("company_id")
      .notNull()
      .unique()
      .references(() => companies.id, { onDelete: "cascade" }),
    defaultPayableAccountId: text("default_payable_account_id").references(
      () => ledgerAccounts.id,
      { onDelete: "set null" },
    ),
    defaultPurchaseAccountId: text("default_purchase_account_id").references(
      () => ledgerAccounts.id,
      { onDelete: "set null" },
    ),
    defaultPurchaseReturnAccountId: text(
      "default_purchase_return_account_id",
    ).references(() => ledgerAccounts.id, { onDelete: "set null" }),
    defaultInputTaxAccountId: text("default_input_tax_account_id").references(
      () => ledgerAccounts.id,
      { onDelete: "set null" },
    ),
    defaultCashAccountId: text("default_cash_account_id").references(
      () => ledgerAccounts.id,
      { onDelete: "set null" },
    ),
    defaultBankAccountId: text("default_bank_account_id").references(
      () => bankAccounts.id,
      { onDelete: "set null" },
    ),
    retainedEarningsAccountId: text("retained_earnings_account_id").references(
      () => ledgerAccounts.id,
      { onDelete: "set null" },
    ),
    roundOffAccountId: text("round_off_account_id").references(
      () => ledgerAccounts.id,
      { onDelete: "set null" },
    ),
    updatedBy: text("updated_by").references(() => users.id),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
);

// ─── Financial Years & Monthly Periods ────────────────────────────────────────

export const financialYears = pgTable(
  "financial_years",
  {
    id: text("id").primaryKey(),
    companyId: text("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    name: text("name").notNull(), // e.g. '2024-25'
    startDate: timestamp("start_date").notNull(),
    endDate: timestamp("end_date").notNull(),
    isActive: boolean("is_active").notNull().default(false),
    isLocked: boolean("is_locked").notNull().default(false),
    isClosed: boolean("is_closed").notNull().default(false),
    lockedBy: text("locked_by").references(() => users.id),
    lockedAt: timestamp("locked_at"),
    closedBy: text("closed_by").references(() => users.id),
    closedAt: timestamp("closed_at"),
    createdBy: text("created_by").references(() => users.id),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => ({
    companyIdx: index("financial_years_company_idx").on(t.companyId),
    companyNameUniq: uniqueIndex("financial_years_company_name_uniq").on(
      t.companyId,
      t.name,
    ),
  }),
);

export const financialPeriods = pgTable(
  "financial_periods",
  {
    id: text("id").primaryKey(),
    companyId: text("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    financialYearId: text("financial_year_id")
      .notNull()
      .references(() => financialYears.id, { onDelete: "cascade" }),
    periodNumber: integer("period_number").notNull(), // 1-12
    name: text("name").notNull(), // 'April 2024'
    startDate: timestamp("start_date").notNull(),
    endDate: timestamp("end_date").notNull(),
    isLocked: boolean("is_locked").notNull().default(false),
    lockedBy: text("locked_by").references(() => users.id),
    lockedAt: timestamp("locked_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => ({
    fyIdx: index("financial_periods_fy_idx").on(t.financialYearId),
    fyPeriodUniq: uniqueIndex("financial_periods_fy_num_uniq").on(
      t.financialYearId,
      t.periodNumber,
    ),
  }),
);

// ─── Vouchers (Double-Entry Header) ───────────────────────────────────────────

export const vouchers = pgTable(
  "vouchers",
  {
    id: text("id").primaryKey(),
    companyId: text("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    voucherNumber: text("voucher_number").notNull(),
    voucherType: voucherTypeEnum("voucher_type").notNull(),
    voucherDate: timestamp("voucher_date").notNull().defaultNow(),
    financialYearId: text("financial_year_id").references(
      () => financialYears.id,
    ),
    financialPeriodId: text("financial_period_id").references(
      () => financialPeriods.id,
    ),
    status: voucherStatusEnum("status").notNull().default("draft"),
    isSystemGenerated: boolean("is_system_generated").notNull().default(false),
    idempotencyKey: text("idempotency_key"),
    // Reversal tracking (posted vouchers are immutable; cancel creates a reversal)
    isReversal: boolean("is_reversal").notNull().default(false),
    reversalOfId: text("reversal_of_id").references(
      (): AnyPgColumn => vouchers.id,
      { onDelete: "set null" },
    ),
    // Source document traceability
    referenceType: text("reference_type"), // 'INV' | 'PAY' | 'RET'
    referenceId: text("reference_id"),
    referenceNumber: text("reference_number"),
    narration: text("narration"),
    totalDebit: numeric("total_debit", { precision: 15, scale: 4 })
      .notNull()
      .default("0"),
    totalCredit: numeric("total_credit", { precision: 15, scale: 4 })
      .notNull()
      .default("0"),
    postedBy: text("posted_by").references(() => users.id),
    postedAt: timestamp("posted_at"),
    cancelledBy: text("cancelled_by").references(() => users.id),
    cancelledAt: timestamp("cancelled_at"),
    cancelReason: text("cancel_reason"),
    createdBy: text("created_by")
      .notNull()
      .references(() => users.id),
    updatedBy: text("updated_by").references(() => users.id),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => ({
    companyIdx: index("vouchers_company_idx").on(t.companyId),
    companyNumberUniq: uniqueIndex("vouchers_company_number_uniq").on(
      t.companyId,
      t.voucherNumber,
    ),
    idempotencyUniq: uniqueIndex("vouchers_company_idempotency_uniq")
      .on(t.companyId, t.idempotencyKey)
      .where(sql`${t.idempotencyKey} IS NOT NULL`),
    typeDateIdx: index("vouchers_type_date_idx").on(
      t.companyId,
      t.voucherType,
      t.voucherDate,
    ),
    referenceIdx: index("vouchers_reference_idx").on(
      t.companyId,
      t.referenceType,
      t.referenceId,
    ),
    statusIdx: index("vouchers_status_idx").on(t.companyId, t.status),
  }),
);

// ─── Voucher Entries (Draft & Posted Lines) ───────────────────────────────────

export const voucherEntries = pgTable(
  "voucher_entries",
  {
    id: text("id").primaryKey(),
    voucherId: text("voucher_id")
      .notNull()
      .references(() => vouchers.id, { onDelete: "cascade" }),
    companyId: text("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    ledgerAccountId: text("ledger_account_id")
      .notNull()
      .references(() => ledgerAccounts.id),
    debitAmount: numeric("debit_amount", { precision: 15, scale: 4 })
      .notNull()
      .default("0"),
    creditAmount: numeric("credit_amount", { precision: 15, scale: 4 })
      .notNull()
      .default("0"),
    partyType: partyTypeEnum("party_type"),
    partyId: text("party_id"),
    departmentId: text("department_id").references(() => departments.id, {
      onDelete: "set null",
    }),
    costCenterId: text("cost_center_id").references(() => costCenters.id, {
      onDelete: "set null",
    }),
    description: text("description"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => ({
    voucherIdx: index("voucher_entries_voucher_idx").on(t.voucherId),
    ledgerIdx: index("voucher_entries_ledger_idx").on(
      t.companyId,
      t.ledgerAccountId,
    ),
    partyIdx: index("voucher_entries_party_idx").on(
      t.companyId,
      t.partyType,
      t.partyId,
    ),
  }),
);

// ─── Append-Only General Ledger (Written ONLY when voucher is POSTED) ─────────

export const accountLedgerEntries = pgTable(
  "account_ledger_entries",
  {
    id: text("id").primaryKey(),
    companyId: text("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    voucherId: text("voucher_id")
      .notNull()
      .references(() => vouchers.id),
    voucherEntryId: text("voucher_entry_id")
      .notNull()
      .references(() => voucherEntries.id),
    ledgerAccountId: text("ledger_account_id")
      .notNull()
      .references(() => ledgerAccounts.id),
    financialYearId: text("financial_year_id").references(
      () => financialYears.id,
    ),
    postingDate: timestamp("posting_date").notNull(),
    debitAmount: numeric("debit_amount", { precision: 15, scale: 4 })
      .notNull()
      .default("0"),
    creditAmount: numeric("credit_amount", { precision: 15, scale: 4 })
      .notNull()
      .default("0"),
    partyType: partyTypeEnum("party_type"),
    partyId: text("party_id"),
    departmentId: text("department_id").references(() => departments.id, {
      onDelete: "set null",
    }),
    costCenterId: text("cost_center_id").references(() => costCenters.id, {
      onDelete: "set null",
    }),
    narration: text("narration"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => ({
    ledgerDateIdx: index("ale_company_ledger_date_idx").on(
      t.companyId,
      t.ledgerAccountId,
      t.postingDate,
    ),
    partyDateIdx: index("ale_company_party_date_idx").on(
      t.companyId,
      t.partyType,
      t.partyId,
      t.postingDate,
    ),
    voucherIdx: index("ale_voucher_idx").on(t.voucherId),
  }),
);
