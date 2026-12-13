# Foreign Key Delete Policy

This document defines the canonical `ON DELETE` policy for all database relationships in Purchase ERP.

## Policy Principles

1. **Financial, transactional, and audit history NEVER cascade-deletes.** Parent deletions (`companies`, `vouchers`, `financial_years`, `suppliers`, `items`, `ledger_accounts`) must use `RESTRICT` or `NO ACTION`.
2. **Master data uses deactivation (`is_active = false`) or soft delete (`deleted_at`),** never physical deletion when referenced by transactions.
3. **Cascade is permitted ONLY for:**
   - Auth/session ephemeral rows (`sessions`, `accounts` -> `users`).
   - Tenant configuration/membership rows (`company_users`, `company_access_roles`, `company_invitations`, `code_configurations`, `code_sequences`, `company_accounting_settings`, `company_feature_overrides`, `subscriptions`) when an unreferenced company is removed (e.g., test cleanup).
   - Master child rows that have no independent financial lifecycle (`supplier_contacts`, `supplier_addresses`, `supplier_items`, `tax_group_rates`, `uom_conversions`, `plan_features`, `subscription_history`).
   - Draft-only child lines (`purchase_request_items`, `rfq_items`, `rfq_vendors`, `vendor_quotation_items`, `purchase_order_items`, `grn_items`, `purchase_invoice_items`, `purchase_return_items`) **only** when the parent document itself is protected from physical deletion once approved/posted.

---

## Foreign Key Delete Matrix

| Parent            | Child                                                                  | Foreign Key              | `ON DELETE`   | Reason                                                                                          |
| ----------------- | ---------------------------------------------------------------------- | ------------------------ | ------------- | ----------------------------------------------------------------------------------------------- |
| `companies`       | `vouchers`                                                             | `company_id`             | **RESTRICT**  | Financial vouchers cannot disappear on company delete                                           |
| `companies`       | `voucher_entries`                                                      | `company_id`             | **RESTRICT**  | Accounting lines cannot disappear on company delete                                             |
| `companies`       | `account_ledger_entries`                                               | `company_id`             | **RESTRICT**  | General ledger history is immutable                                                             |
| `companies`       | `financial_years`                                                      | `company_id`             | **RESTRICT**  | Fiscal calendar protects posted periods                                                         |
| `companies`       | `financial_periods`                                                    | `company_id`             | **RESTRICT**  | Period lock history cannot cascade-delete                                                       |
| `companies`       | `purchase_requests`                                                    | `company_id`             | **RESTRICT**  | Procurement history cannot cascade-delete                                                       |
| `companies`       | `request_for_quotations`                                               | `company_id`             | **RESTRICT**  | Procurement history cannot cascade-delete                                                       |
| `companies`       | `purchase_orders`                                                      | `company_id`             | **RESTRICT**  | Contractual PO history cannot cascade-delete                                                    |
| `companies`       | `goods_receipt_notes`                                                  | `company_id`             | **RESTRICT**  | Inventory receipt history cannot cascade-delete                                                 |
| `companies`       | `purchase_invoices`                                                    | `company_id`             | **RESTRICT**  | Statutory invoice history cannot cascade-delete                                                 |
| `companies`       | `payments`                                                             | `company_id`             | **RESTRICT**  | Payment history cannot cascade-delete                                                           |
| `companies`       | `purchase_returns`                                                     | `company_id`             | **RESTRICT**  | Return history cannot cascade-delete                                                            |
| `companies`       | `approval_instances`                                                   | `company_id`             | **RESTRICT**  | Approval audit trail cannot cascade-delete                                                      |
| `vouchers`        | `voucher_entries`                                                      | `voucher_id`             | **RESTRICT**  | Prevents silent deletion of voucher lines; draft cleanup must be explicit                       |
| `financial_years` | `financial_periods`                                                    | `financial_year_id`      | **RESTRICT**  | Prevents deleting a year that owns locked/posted periods                                        |
| `account_groups`  | `ledger_accounts`                                                      | `group_id`               | **NO ACTION** | Cannot delete account group with ledgers                                                        |
| `ledger_accounts` | `bank_accounts`                                                        | `ledger_account_id`      | **NO ACTION** | Cannot delete ledger linked to bank account                                                     |
| `ledger_accounts` | `voucher_entries`                                                      | `ledger_account_id`      | **NO ACTION** | Ledger with entries cannot be deleted                                                           |
| `suppliers`       | `purchase_orders` / `purchase_invoices` / `payments`                   | `supplier_id`            | **NO ACTION** | Historical supplier transactions must remain intact                                             |
| `items`           | `purchase_order_items` / `grn_items` / `purchase_invoice_items`        | `item_id`                | **NO ACTION** | Historical item transactions must remain intact                                                 |
| `companies`       | `company_users`, `company_access_roles`, `company_invitations`         | `company_id`             | **CASCADE**   | Tenant membership/RBAC config has no standalone lifecycle without company                       |
| `companies`       | `code_configurations`, `code_sequences`, `company_accounting_settings` | `company_id`             | **CASCADE**   | Tenant config/counters belong solely to the company                                             |
| `companies`       | Master tables (`units_of_measure`, `departments`, etc.)                | `company_id`             | **CASCADE**   | Master tables are blocked from deletion by `NO ACTION` on any referencing transactions/settings |
| `users`           | `sessions`, `accounts`, `platform_admins`                              | `user_id`                | **CASCADE**   | Auth credentials belong strictly to the user                                                    |
| `users`           | `audit_logs`, `vouchers`, `purchase_*`, `approval_*`                   | `created_by` / `user_id` | **NO ACTION** | Actor references in history cannot be silently erased                                           |
