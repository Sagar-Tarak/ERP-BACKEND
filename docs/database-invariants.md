# Database Invariants (Single Source of Truth)

These invariants are architectural contracts enforced at the database and service layers. No feature, migration, or refactor may violate them.

---

## Enforced Today (Active Schema & Services)

1. **Tenant Isolation at DB & Service Level:**
   - Every tenant-owned record belongs to exactly one `company_id`.
   - Cross-company master and accounting references (`cost_centers -> departments`, `budgets -> departments/cost_centers`, `items -> categories/uom/tax_rates/ledgers`, `suppliers -> payment_terms/ledgers`, `tax_rates -> ledgers`, `bank_accounts -> ledgers`, `ledger_accounts -> account_groups`, `company_accounting_settings -> ledgers/bank_accounts`) are blocked at the PostgreSQL level via composite foreign keys `(company_id, ref_id) -> target(company_id, id)`.
2. **Financial & Transactional History Never Cascade-Deletes:**
   - `vouchers`, `voucher_entries`, `account_ledger_entries`, `financial_years`, `financial_periods`, `purchase_*`, `payments`, `goods_receipt_notes`, and `approval_instances` use `ON DELETE RESTRICT` to `companies` (and `vouchers -> voucher_entries`, `financial_years -> financial_periods`).
3. **Soft-Delete Uniqueness & Deactivation:**
   - Soft-deletable master codes/abbreviations use partial unique indexes `WHERE (deleted_at IS NULL)`.
   - Active department names are case-insensitively unique per company (`(company_id, LOWER(name)) WHERE (deleted_at IS NULL)`).
   - Default flags (`bank_accounts`, `warehouses`, `payment_terms`) are unique per company via `WHERE (is_default = true AND deleted_at IS NULL)`.
4. **Database-Backed RBAC & Primary Company:**
   - `platform_admins.is_super_admin` is the sole source of super-admin authority; runtime never reads email allowlists.
   - `company_users_primary_user` (`WHERE is_primary`) allows at most one primary company per user.
   - Policy and member access writes claim `companies.authority_revision` inside a transaction (`409 Conflict` on stale writes).
5. **Atomic Document Numbering & Idempotency:**
   - `code_sequences` reserves numbers atomically via `INSERT ... ON CONFLICT DO UPDATE` scoped by `(company_id, module, period_key)`.
   - `idempotency_keys` enforces unique `(company_id, purpose, key)` with `request_hash` verification.
6. **Domain `CHECK` Constraints:**
   - Non-negative amounts, rates, days, start numbers, and positive padding/conversion factors are enforced by PostgreSQL `CHECK` constraints (`padding_length > 0`, `days >= 0`, `rate >= 0`, `allocated_amount >= 0`, `conversion_factor > 0`, `start_date <= end_date`, `debit_amount >= 0`, `credit_amount >= 0`, `NOT (debit_amount > 0 AND credit_amount > 0)`).
7. **Append-Only Audit Trail:**
   - `audit_logs` records are never updated or deleted by application code.

---

## Required Invariants for Future Modules (Must Be Implemented With Those Modules)

When implementing `src/modules/accounting`, `src/modules/purchase`, `src/modules/approvals`, or `hr.prisma`:

8. **Accounting Immutability (`src/modules/accounting`):**
   - Posted vouchers (`status = 'posted'`) and their `voucher_entries` / `account_ledger_entries` must be immutable (enforced by a PostgreSQL `BEFORE UPDATE/DELETE` trigger + service guards). Corrections must use reversal vouchers (`reversal_of_id`).
9. **Double-Entry Balance (`src/modules/accounting`):**
   - A posted voucher must satisfy `SUM(debit_amount) = SUM(credit_amount)` atomically inside `runInTransaction` using exact `Prisma.Decimal` (`assertVoucherBalanced`) and `withIdempotency`.
10. **Financial Period Locking (`src/modules/accounting`):**
    - Every posting path must call `assertOpenFiscalPeriod` inside the posting transaction; closed years and locked/closed periods must reject normal postings.
11. **Procurement State Machines & 3-Way Matching (`src/modules/purchase`):**
    - All document transitions must use `defineLifecycle` with conditional `updateMany` + optimistic `version` checks (`409` on stale writes).
    - `purchase_invoice_items` must link to `purchase_order_items` / `grn_items` and enforce configurable over-receiving / over-invoicing limits.
12. **Historical Commercial & Tax Snapshots (`src/modules/purchase`):**
    - POs and Purchase Invoices must snapshot supplier name, tax ID, billing/shipping address, payment terms, and line tax rate/amount at issue/posting time so later master edits never alter historical documents.
13. **Immutable Approval Versioning (`src/modules/approvals`):**
    - `approval_instances` must bind to an immutable `approval_template_versions` record so editing a template never alters in-flight approvals.
14. **HRMS Separation (`hr.prisma`):**
    - Future HR tables must live in `prisma/schema/hr.prisma` and reuse shared `companies`, `departments`, `users`, `approvals`, `attachments`, `notifications`, and `audit_logs` without coupling to `purchase.prisma`.
