# Database Hardening Audit

**Date:** 2026-12-13  
**Scope:** Full audit of `prisma/schema/*.prisma`, `prisma/migrations/*`, `src/modules/**`, `src/core/access/**`, and `src/shared/db/**`.  
**Scope Rule:** Only P0/P1 database changes required by **currently implemented modules** are applied now. Findings for **unimplemented modules** (`src/modules/purchase`, `src/modules/accounting` posting/periods, `src/modules/approvals`, future `hr.prisma`) are recorded here and in `docs/database-invariants.md` as the single source of truth for implementation.

---

## Summary of Findings

| ID    | Severity | Status                       | Domain                                | Summary                                                                                                                                          |
| ----- | -------- | ---------------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| DB-01 | CRITICAL | **Fix Now (P0)**             | `accounting`, `purchase`, `approvals` | `ON DELETE CASCADE` on `companies` and `vouchers`/`financial_years` can silently destroy financial & transactional history                       |
| DB-02 | CRITICAL | **Fix Now (P0)**             | `masters`, `accounting`               | Cross-tenant FK references (`company_id` mismatch) only guarded in TypeScript (`tenant-guard.ts`), not at DB level                               |
| DB-03 | HIGH     | **Fix Now (P0)**             | `tenants`, `masters`, `accounting`    | Missing `CHECK` constraints for non-negative money/rates/days/padding and valid date ranges                                                      |
| DB-04 | HIGH     | **Fix Now (P1)**             | `masters` (`departments`)             | `departments.name` uniqueness enforced only in `departments.service.ts`, not via DB partial unique index                                         |
| DB-05 | CRITICAL | **Deferred (Future Module)** | `accounting` (vouchers)               | Posted voucher immutability & balanced-entry (`SUM(debit) = SUM(credit)`) DB trigger/check needed when `src/modules/accounting` is built         |
| DB-06 | HIGH     | **Deferred (Future Module)** | `purchase`                            | Procurement state machines, optimistic `version`, 3-way matching links, and commercial/tax snapshots needed when `src/modules/purchase` is built |
| DB-07 | HIGH     | **Deferred (Future Module)** | `approvals`                           | Immutable `approval_template_versions` needed when `src/modules/approvals` is built                                                              |
| DB-08 | MEDIUM   | **Evaluated — Keep Current** | `tenants` (RBAC)                      | `permissions TEXT[]` + `direct_denials TEXT[]` + `authorityRevision` is sufficient for fixed 7-role catalog; no normalization needed yet         |
| DB-09 | MEDIUM   | **Evaluated — Deferred**     | PostgreSQL RLS                        | Do not enable RLS without per-transaction `SET LOCAL` wrapper; connection pooling would risk tenant leakage                                      |

---

## Detailed Findings

### DB-01 — Dangerous `ON DELETE CASCADE` on Financial & Transactional History

- **Severity:** CRITICAL
- **Affected Tables:** `vouchers`, `voucher_entries`, `account_ledger_entries`, `financial_years`, `financial_periods`, `purchase_requests`, `request_for_quotations`, `purchase_orders`, `goods_receipt_notes`, `purchase_invoices`, `payments`, `purchase_returns`, `approval_instances`.
- **Affected Code:** `prisma/schema/accounting.prisma`, `prisma/schema/purchase.prisma`, `prisma/schema/approvals.prisma`.
- **Current Behavior:** Deleting a `companies` row cascades to all financial/procurement/approval tables; deleting `vouchers` cascades to `voucher_entries`; deleting `financial_years` cascades to `financial_periods`.
- **Failure Scenario:** An accidental company or voucher delete silently erases ledger history, audit trails, and statutory financial records.
- **Proposed Fix:** Change `onDelete: Cascade` to `onDelete: Restrict` on financial, procurement, and approval history FKs. Keep `Cascade` on `company_users`, `company_access_roles`, `company_invitations`, `code_configurations`, `code_sequences`, `company_accounting_settings`, and unreferenced master tables so empty/test companies can still be cleaned up cleanly.
- **Migration Risk:** Low (constraint-only `ALTER TABLE ... DROP CONSTRAINT / ADD CONSTRAINT`).
- **Backward-Compatibility Risk:** None for normal operation; `access.integration.ts` deletes test companies that have no vouchers/orders/approvals.

### DB-02 — Cross-Tenant Foreign Key References Not Enforced by PostgreSQL

- **Severity:** CRITICAL
- **Affected Tables:** `cost_centers` -> `departments`, `budgets` -> `departments`/`cost_centers`, `items` -> `item_categories`/`units_of_measure`/`tax_rates`/`ledger_accounts`, `suppliers` -> `payment_terms`/`ledger_accounts`, `tax_rates` -> `ledger_accounts`, `bank_accounts` -> `ledger_accounts`, `ledger_accounts` -> `account_groups`, `company_accounting_settings` -> `ledger_accounts`/`bank_accounts`.
- **Affected Code:** `src/shared/db/tenant-guard.ts` (`assertBelongsToCompany`), all master & accounting-settings services.
- **Current Behavior:** FKs reference only `(id)`, relying on `assertBelongsToCompany` in TypeScript.
- **Failure Scenario:** A bug or raw SQL/script bug links Company B's item, supplier, or accounting setting to Company A's ledger account or department.
- **Proposed Fix:** Add `UNIQUE (company_id, id)` on tenant-owned master/ledger tables and add composite foreign keys `(company_id, <fk_id>) REFERENCES target(company_id, id)` (PostgreSQL `MATCH SIMPLE` skips the check when `<fk_id>` is `NULL`).
- **Migration Risk:** Low after verifying zero cross-company rows exist in the live DB.
- **Backward-Compatibility Risk:** None; valid same-company references are unaffected.

### DB-03 — Missing Database `CHECK` Constraints on Active Tables

- **Severity:** HIGH
- **Affected Tables:** `code_configurations`, `payment_terms`, `budgets`, `tax_rates`, `uom_conversions`, `items`, `financial_years`, `financial_periods`, `vouchers`, `voucher_entries`, `ledger_accounts`.
- **Affected Code:** Zod schemas in `src/modules/masters/*` and `src/modules/code-configurations/*`.
- **Current Behavior:** Negative days, negative tax rates, zero/negative conversion factors, zero padding lengths, or inverted fiscal dates are only blocked by Zod.
- **Failure Scenario:** Direct DB writes, seeds, or future service bugs insert invalid negative quantities/rates/padding.
- **Proposed Fix:** Add PostgreSQL `CHECK` constraints (`padding_length > 0`, `start_number >= 0`, `days >= 0`, `allocated_amount >= 0`, `rate >= 0`, `conversion_factor > 0`, `standard_price IS NULL OR standard_price >= 0`, `start_date <= end_date`, `debit_amount >= 0`, `credit_amount >= 0`, `NOT (debit_amount > 0 AND credit_amount > 0)`).
- **Migration Risk:** Low (validated against live DB first).
- **Backward-Compatibility Risk:** None.

### DB-04 — Department Name Uniqueness Only in Application Layer

- **Severity:** HIGH
- **Affected Tables:** `departments`
- **Affected Code:** `src/modules/masters/departments/departments.service.ts`
- **Current Behavior:** `assertUniqueInCompany` checks case-insensitive `name` uniqueness in service code, while DB only has `departments_company_code_uniq`.
- **Failure Scenario:** Concurrent `createDepartment` requests with the same name can race past `findFirst` and create duplicate active departments.
- **Proposed Fix:** Add `CREATE UNIQUE INDEX departments_company_name_uniq ON departments(company_id, LOWER(name)) WHERE (deleted_at IS NULL)` after verifying zero duplicates exist.
- **Migration Risk:** Low (verified 0 duplicates in live DB).
- **Backward-Compatibility Risk:** None.

### DB-05 — Accounting Immutability & Double-Entry DB Enforcement (Deferred)

- **Severity:** CRITICAL (when `src/modules/accounting` is implemented)
- **Affected Tables:** `vouchers`, `voucher_entries`, `account_ledger_entries`, `financial_periods`
- **Current Behavior:** `src/shared/utils/money.ts` (`assertVoucherBalanced`) and `src/shared/db/fiscal-guard.ts` exist, but no voucher-posting API exists yet.
- **Proposed Future Fix:** When implementing `src/modules/accounting`:
  - Add PostgreSQL `BEFORE UPDATE/DELETE` trigger blocking mutations on `vouchers` where `OLD.status = 'posted'` (except `posted -> cancelled` reversal metadata if allowed) and blocking `voucher_entries` / `account_ledger_entries` edits for posted vouchers.
  - Enforce `SUM(debit_amount) = SUM(credit_amount)` and `financial_periods` status (`OPEN` / `SOFT_CLOSED` / `CLOSED`) atomically inside `runInTransaction` + `withIdempotency`.

### DB-06 — Procurement State Machines, 3-Way Matching & Snapshots (Deferred)

- **Severity:** HIGH (when `src/modules/purchase` is implemented)
- **Affected Tables:** `purchase_requests`, `request_for_quotations`, `vendor_quotations`, `purchase_orders`, `goods_receipt_notes`, `purchase_invoices`, `payments`, `purchase_returns`
- **Current Behavior:** Tables exist in `purchase.prisma` with `grn_items.po_item_id`, `purchase_invoice_items.po_item_id`, `purchase_invoice_items.grn_item_id`, but no procurement workflow APIs exist yet.
- **Proposed Future Fix:** Add `version INTEGER NOT NULL DEFAULT 1` for optimistic locking, supplier/tax/address snapshot columns on PO & Invoice, `defineLifecycle` state machines, and `withIdempotency` on confirmation/posting endpoints.

### DB-07 — Approval Template Versioning (Deferred)

- **Severity:** HIGH (when `src/modules/approvals` is implemented)
- **Affected Tables:** `approval_templates`, `approval_template_steps`, `approval_instances`
- **Proposed Future Fix:** Introduce `approval_template_versions` and point `approval_instances.template_version_id` to an immutable version before activating the approval engine.

### DB-08 & DB-09 — Architectural Evaluations (No Migration Needed)

- **RBAC (`company_access_roles.permissions TEXT[]`, `company_users.direct_denials TEXT[]`):** Keep array-based RBAC. The permission catalog is code-defined, companies have 7 fixed roles, and `authorityRevision` handles concurrency cleanly. Re-evaluate only if custom user-defined roles are introduced.
- **PostgreSQL RLS:** Do not enable RLS yet. Prisma connection pooling across requests can leak session variables (`SET app.company_id`) unless every query is wrapped in a transaction with `SET LOCAL`. Current defense-in-depth (`requireCompany` + `tenant-guard.ts` + composite tenant FKs) is safer for the current architecture.
