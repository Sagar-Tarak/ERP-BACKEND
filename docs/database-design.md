# Purchase ERP — Database Design Document

**Database:** PostgreSQL  
**ORM / Migrations:** Prisma 7 (`prisma/schema/*.prisma`, `previewFeatures = ["partialIndexes"]`)  
**Applied Migrations:** 6 (`0001_init`, `0002_default_uniqueness`, `0003_payment_terms_default`, `20261212104216_idempotency_keys`, `202612130001_access_policy`, `202612130002_p0_p1_db_hardening`)

---

## 1. Architectural Overview

The database is organized into 8 schema domains under `prisma/schema/`:

| Schema File         | Domain                                                          | Key Models                                                                                                                                                                                                                                                                                                                          |
| ------------------- | --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `auth.prisma`       | Authentication (Better Auth)                                    | `users`, `sessions`, `accounts`, `verifications`                                                                                                                                                                                                                                                                                    |
| `platform.prisma`   | Platform Admin, Billing, Audit                                  | `platformAdmins`, `plans`, `planFeatures`, `features`, `subscriptions`, `subscriptionHistory`, `companyFeatureOverrides`, `auditLogs`                                                                                                                                                                                               |
| `tenants.prisma`    | Multi-Tenancy, Access Policy, Numbering                         | `companies`, `companyUsers`, `companyAccessRoles`, `companyInvitations`, `codeConfigurations`, `codeSequences`                                                                                                                                                                                                                      |
| `masters.prisma`    | Business & Inventory Masters                                    | `unitsOfMeasure`, `uomConversions`, `itemCategories`, `items`, `taxRates`, `taxGroups`, `taxGroupRates`, `paymentTerms`, `warehouses`, `departments`, `costCenters`, `budgets`, `suppliers`, `supplierContacts`, `supplierAddresses`, `supplierItems`                                                                               |
| `accounting.prisma` | Chart of Accounts & General Ledger                              | `accountGroups`, `ledgerAccounts`, `bankAccounts`, `companyAccountingSettings`, `financialYears`, `financialPeriods`, `vouchers`, `voucherEntries`, `accountLedgerEntries`                                                                                                                                                          |
| `purchase.prisma`   | Procurement & Payables Workflows _(schema ready; APIs pending)_ | `purchaseRequests`, `purchaseRequestItems`, `requestForQuotations`, `rfqItems`, `rfqVendors`, `vendorQuotations`, `vendorQuotationItems`, `purchaseOrders`, `purchaseOrderItems`, `poAmendments`, `goodsReceiptNotes`, `grnItems`, `purchaseInvoices`, `purchaseInvoiceItems`, `payments`, `purchaseReturns`, `purchaseReturnItems` |
| `approvals.prisma`  | Configurable Approval Engine _(schema ready; APIs pending)_     | `approvalTemplates`, `approvalTemplateSteps`, `approvalStepApprovers`, `approvalRules`, `approvalInstances`, `approvalInstanceSteps`, `approvalActions`                                                                                                                                                                             |
| `common.prisma`     | Cross-Cutting Infrastructure                                    | `attachments`, `notifications`, `idempotencyKeys`                                                                                                                                                                                                                                                                                   |

### Core Design Conventions

- **Identifiers:** Text/UUID primary keys (`String @id`) across all tables.
- **Naming:** Prisma models and fields use `camelCase`; `@map` / `@@map` preserve `snake_case` PostgreSQL identifiers.
- **Tenant Isolation:** Every business, master, accounting, approval, and workflow table carries `company_id` with `ON DELETE CASCADE` to `companies(id)` and an index on `company_id`.
- **Precision:** Monetary amounts, rates, quantities, and tax values use `DECIMAL(15, 4)` / `DECIMAL(12, 4)` / `DECIMAL(10, 4)` (never floating-point).
- **Soft Deletes:** Master entities use `deleted_at TIMESTAMP(6)` paired with `is_active BOOLEAN` (or `status` on `suppliers`) and partial unique indexes `WHERE (deleted_at IS NULL)`.

---

## 2. Entity-Relationship Overview (Core Production Relationships)

```mermaid
erDiagram
  users ||--o| platform_admins : "is_super_admin"
  users ||--o{ company_users : "memberships"
  companies ||--o{ company_users : "members"
  companies ||--o{ company_access_roles : "role_grants"
  companies ||--o{ code_configurations : "numbering_rules"
  companies ||--o{ code_sequences : "atomic_counters"
  companies ||--o| company_accounting_settings : "default_accounts"
  companies ||--o{ departments : "owns"
  companies ||--o{ cost_centers : "owns"
  departments ||--o{ cost_centers : "company_id+department_id"
  companies ||--o{ account_groups : "owns"
  account_groups ||--o{ ledger_accounts : "company_id+group_id"
  ledger_accounts ||--o{ bank_accounts : "company_id+ledger_account_id"
  companies ||--o{ financial_years : "RESTRICT"
  financial_years ||--o{ financial_periods : "RESTRICT"
  companies ||--o{ vouchers : "RESTRICT"
  vouchers ||--o{ voucher_entries : "RESTRICT"
  vouchers ||--o{ account_ledger_entries : "NO ACTION"
```

---

## 3. Multi-Tenancy & Enterprise Access Control

```
users 1──0..1 platform_admins (is_super_admin)
  │
  └──0..* company_users (company_id, user_id, role, is_active, is_primary, direct_denials[])
            │
            └──*──1 companies (enabled_modules[], authority_revision, is_active)
                      ├──1..7 company_access_roles (company_id, role, permissions[])
                      └──0..* company_invitations (company_id, email, role, token, status)
```

### Key Access-Control Tables & Constraints

- **`platform_admins`:** `user_id` is unique (`FK -> users.id ON DELETE CASCADE`). Stores `is_super_admin` in the database; runtime authorization never reads email allowlists.
- **`companies`:**
  - `enabled_modules TEXT[] NOT NULL DEFAULT '{}'`: Company-level module entitlements (`company`, `masters`, `procurement`, `finance`), separate from billing plans and feature flags.
  - `authority_revision INTEGER NOT NULL DEFAULT 0`: Optimistic concurrency counter incremented on every policy, role, or member access mutation.
- **`company_access_roles`:** Composite PK `(company_id, role)` storing `permissions TEXT[]`.
- **`company_users`:**
  - Unique `(company_id, user_id)` (`company_users_company_user_uniq`).
  - `direct_denials TEXT[] NOT NULL DEFAULT '{}'`: Per-member explicit permission denials evaluated after role grants.
  - `is_primary BOOLEAN NOT NULL DEFAULT false` with partial unique index `company_users_primary_user ON company_users(user_id) WHERE is_primary` — guarantees at most one primary company per user.

---

## 3. Code Generation & Idempotency

- **`code_configurations`:** Unique `(company_id, module)` (`code_config_company_module_uniq`) storing prefix, suffix, separator, `date_format`, `reset_frequency`, `padding_length`, and `start_number`.
- **`code_sequences`:** Unique `(company_id, module, period_key)` (`code_seq_company_module_period_uniq`) for atomic sequence increments via `UPSERT`.
- **`idempotency_keys`:** Unique `(company_id, purpose, key)` (`idempotency_keys_scope_uniq`) storing `request_hash` and serialized `result` JSON for safe retries on posting/confirmation commands.
- **`vouchers`:** Partial unique index `vouchers_company_idempotency_uniq` on `(company_id, idempotency_key) WHERE (idempotency_key IS NOT NULL)`.

---

## 4. Partial Indexes (Soft Delete & Uniqueness)

PostgreSQL partial unique indexes allow soft-deleted records (`deleted_at IS NOT NULL`) to be replaced or recreated with the same code/abbreviation without constraint collisions:

| Table              | Index Name                              | Indexed Columns                 | Predicate                                          |
| ------------------ | --------------------------------------- | ------------------------------- | -------------------------------------------------- |
| `account_groups`   | `account_groups_company_code_uniq`      | `(company_id, code)`            | `WHERE (deleted_at IS NULL)`                       |
| `bank_accounts`    | `bank_accounts_company_code_uniq`       | `(company_id, code)`            | `WHERE (deleted_at IS NULL)`                       |
| `bank_accounts`    | `bank_accounts_one_default_per_company` | `(company_id)`                  | `WHERE (is_default = true AND deleted_at IS NULL)` |
| `cost_centers`     | `cost_centers_company_code_uniq`        | `(company_id, code)`            | `WHERE (deleted_at IS NULL)`                       |
| `departments`      | `departments_company_code_uniq`         | `(company_id, code)`            | `WHERE (deleted_at IS NULL)`                       |
| `items`            | `items_company_code_uniq`               | `(company_id, code)`            | `WHERE (deleted_at IS NULL)`                       |
| `ledger_accounts`  | `ledger_accounts_company_code_uniq`     | `(company_id, code)`            | `WHERE (deleted_at IS NULL)`                       |
| `payment_terms`    | `payment_terms_company_code_uniq`       | `(company_id, code)`            | `WHERE (deleted_at IS NULL)`                       |
| `payment_terms`    | `payment_terms_one_default_per_company` | `(company_id)`                  | `WHERE (is_default = true AND deleted_at IS NULL)` |
| `suppliers`        | `suppliers_company_code_uniq`           | `(company_id, code)`            | `WHERE (deleted_at IS NULL)`                       |
| `tax_rates`        | `tax_rates_company_code_uniq`           | `(company_id, code)`            | `WHERE (deleted_at IS NULL)`                       |
| `units_of_measure` | `uom_company_abbrev_uniq`               | `(company_id, abbreviation)`    | `WHERE (deleted_at IS NULL)`                       |
| `warehouses`       | `warehouses_company_code_uniq`          | `(company_id, code)`            | `WHERE (deleted_at IS NULL)`                       |
| `warehouses`       | `warehouses_one_default_per_company`    | `(company_id)`                  | `WHERE (is_default = true AND deleted_at IS NULL)` |
| `company_users`    | `company_users_primary_user`            | `(user_id)`                     | `WHERE is_primary`                                 |
| `vouchers`         | `vouchers_company_idempotency_uniq`     | `(company_id, idempotency_key)` | `WHERE (idempotency_key IS NOT NULL)`              |

---

## 5. Master Data, Accounting & Procurement Domains

### Masters (`masters.prisma`)

- **Inventory & Catalog:** `units_of_measure`, `uom_conversions` (unique `(company_id, from_uom_id, to_uom_id)`), `item_categories` (self-referencing tree via `parent_id`), `items` (links to `item_categories`, `units_of_measure`, `tax_rates`, `ledger_accounts`).
- **Organization & Budgeting:** `departments`, `cost_centers` (optional `department_id`), `budgets` (per `department_id`/`cost_center_id` and `financial_year`, deactivated via `is_active`, no `deleted_at`), `warehouses`.
- **Commercial & Tax:** `tax_rates`, `tax_groups`, `tax_group_rates` (unique `(tax_group_id, tax_rate_id)`), `payment_terms`, `suppliers` with child tables `supplier_contacts`, `supplier_addresses`, `supplier_items` (unique `(supplier_id, item_id)`).

### Accounting (`accounting.prisma`)

- **Chart of Accounts:** `account_groups` (hierarchical via `parent_id`, `account_nature` enum, `is_system` protection) → `ledger_accounts` (`opening_balance`, `opening_balance_type`, `is_system` protection) → `bank_accounts` (1:1/N:1 `ledger_account_id`).
- **Company Defaults:** `company_accounting_settings` (1:1 with `companies`, maps default payable, purchase, purchase return, input tax, cash, bank, retained earnings, and round-off accounts).
- **Fiscal Calendar & Ledger Posting:** `financial_years` (unique `(company_id, name)`) → `financial_periods` (unique `(financial_year_id, period_number)`, `is_locked`), `vouchers` (unique `(company_id, voucher_number)`, supports `is_reversal` / `reversal_of_id`) → `voucher_entries` → `account_ledger_entries` (indexed by `(company_id, ledger_account_id, posting_date)` and `(company_id, party_type, party_id, posting_date)`).

### Procurement & Approvals (`purchase.prisma`, `approvals.prisma`)

- Full relational schema is defined for the procure-to-pay lifecycle: `purchase_requests` → `request_for_quotations` (`rfq_vendors` → `vendor_quotations`) → `purchase_orders` (`po_amendments`) → `goods_receipt_notes` → `purchase_invoices` → `payments` and `purchase_returns`.
- Approval engine models (`approval_templates`, `approval_template_steps`, `approval_step_approvers`, `approval_rules`, `approval_instances`, `approval_instance_steps`, `approval_actions`) link to procurement documents via `approval_instance_id`.
- **Current Implementation Status:** Procurement and approval tables are migrated in PostgreSQL, while their backend service/route modules (`src/modules/purchase`, `src/modules/accounting`) are not yet implemented.

---

## 6. Known Schema Observations & Hardening Notes

- **`departments_company_name_uniq`:** Partial unique index `(company_id, LOWER(name)) WHERE (deleted_at IS NULL)` enforces case-insensitive department name uniqueness per company.
- **Composite Tenant Foreign Keys:** `(company_id, <fk_id>) -> target(company_id, id)` on `cost_centers`, `budgets`, `items`, `suppliers`, `tax_rates`, `bank_accounts`, `ledger_accounts`, and `company_accounting_settings` prevent cross-company references at the PostgreSQL level.
- **`ON DELETE RESTRICT` on Financial & Transactional History:** `vouchers`, `voucher_entries`, `account_ledger_entries`, `financial_years`, `financial_periods`, `purchase_*`, `payments`, `goods_receipt_notes`, and `approval_instances` reject parent deletion.
- **`CHECK` Constraints:** Non-negative rates, days, allocated budgets, standard prices, voucher totals/debits/credits, positive padding/conversion factors, single-sided voucher entries, and `start_date <= end_date` on fiscal years/periods.
- **Single Source of Truth Docs:** See [database-invariants.md](file:///home/swayze/Projects/purchase/backend/docs/database-invariants.md), [foreign-key-delete-policy.md](file:///home/swayze/Projects/purchase/backend/docs/foreign-key-delete-policy.md), and [database-hardening-audit.md](file:///home/swayze/Projects/purchase/backend/docs/database-hardening-audit.md).
