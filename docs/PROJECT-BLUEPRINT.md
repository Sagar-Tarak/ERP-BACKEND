# Purchase ERP — Single Source of Truth (Master Project Blueprint)

> **Purpose:** This document is the **one authoritative source of truth** for the entire Purchase ERP project (`backend` + `purchase_frontend` + PostgreSQL database). It defines what is already built, what must be built next, what is explicitly out of scope, and the non-negotiable architectural and database rules.

---

## 1. Project Identity & Tech Stack

| Layer        | Technology                                                                                                                               | Root Path                                          |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| **Backend**  | Bun, Express 5, TypeScript, Prisma 7, PostgreSQL, Better Auth, Zod, Pino                                                                 | `/home/swayze/Projects/purchase/backend`           |
| **Frontend** | React 19, TypeScript, Vite 8, React Router 8, TanStack Query 5, TanStack Table 9, Ant Design / ProComponents, Tailwind CSS, Zustand, Zod | `/home/swayze/Projects/purchase/purchase_frontend` |
| **Database** | PostgreSQL (`prisma/schema/*.prisma`, `previewFeatures = ["partialIndexes"]`)                                                            | `/home/swayze/Projects/purchase/backend/prisma`    |

---

## 2. What Is Built Right Now (Implemented & Verified)

### A. Authentication, Multi-Tenancy & Enterprise Access Control

- **Authentication:** Better Auth (`/api/auth/*splat`) with rate limiting, `helmet`, `cors`, HTTP-only session cookies.
- **Database-Backed Super Admin:** `platform_admins.is_super_admin` is the sole runtime source of super-admin privilege (`SUPER_ADMIN_EMAILS` is used only for one-time `db:backfill-platform-admins`).
- **Central Authority Resolver (`src/core/access/`):**
  - `access-catalog.ts`: Typed modules (`company`, `masters`, `procurement`, `finance`) and permissions with prerequisite dependencies.
  - `resolve-authority.ts`: Pure fail-closed calculator (inactive user/company → 0 permissions; disabled module → blocks all owned permissions including direct grants; `directDenials` override grants and cascade-remove dependent permissions).
  - `load-authority.ts`: Loads `platformAdmins` and active `companyUsers` in a `RepeatableRead` transaction.
  - Single resolver drives: API guards (`requirePermission`, `requireAnyPermission`), `/api/me`, `/api/navigation/me`, access previews (`POST /api/companies/:id/access/preview`), and delegation (`assertDelegation`).
- **Tenant Isolation:**
  - Server-owned tenant context; mismatched `x-company-id` / `companyId` returns `403`.
  - Users with multiple active memberships without `isPrimary = true` are blocked with `409` until a platform admin assigns a primary company.
  - Super Admin privilege never grants tenant business permissions or bypasses tenant isolation.
- **Access Management API & UI:**
  - `GET/PUT /api/companies/:id/access`, `GET/PUT /api/companies/:id/access/members/:memberId`, `POST /api/companies/:id/access/preview`.
  - Optimistic concurrency via `companies.authority_revision` (`409` on stale writes), last-owner protection, delegation limits, and durable `audit_logs` (`tableName: "access_policy"`).
  - Frontend `CompanyAccessTab.tsx` with Zod-validated API clients (`access.api.ts`).

### B. Platform, Company & System Modules

- **Platform Admin (`/api/platform/*`):** Plans, subscriptions, feature flags, per-company feature overrides, and audit log querying.
- **Companies (`/api/companies/*`):** Company CRUD, status toggle, platform stats, direct user creation, invitations, current company profile, and `company_accounting_settings`.
- **Code Configurations (`/api/code-configurations/*`):** Configurable prefixes, suffixes, separators, date formats, fiscal/monthly/global resets, preview, and atomic sequence generation (`code_sequences`) via PostgreSQL `UPSERT`.
- **Idempotency (`src/shared/db/idempotency.ts`):** `withIdempotency` using `idempotency_keys` (`(company_id, purpose, key)` + `request_hash` verification).

### C. Master Modules (19 Implemented End-to-End)

Every master module follows the 5-file backend structure (`routes`, `controller`, `schema`, `query.config`, `service`) with `list`, `lookup` (`GET /lookup` guarded by `requireAnyPermission(["masters:lookup", "masters:read"])`), `getById`, `create`, `update`, and `delete`/deactivate:

1. **Units of Measure (`uom`)** + UOM conversions
2. **Taxes (`taxes`)** — Tax rates & Tax groups
3. **Warehouses (`warehouses`)** — Default warehouse flag protection
4. **Payment Terms (`payment-terms`)** — Default payment term flag protection
5. **Departments (`departments`)** — Case-insensitive unique name per company
6. **Cost Centers (`cost-centers`)** — Composite FK to `departments`
7. **Budgets (`budgets`)** — Composite FKs to `departments` / `cost_centers` (deactivation only)
8. **Item Categories (`categories`)** — Hierarchical `parentId`
9. **Items (`items`)** — Composite FKs to `categories`, `uom`, `tax_rates`, `ledger_accounts`
10. **Suppliers (`suppliers`)** + Contacts, Addresses, Supplier Items
11. **Account Groups (`account-groups`)** — Hierarchical CoA groups (`is_system` protected)
12. **Ledger Accounts (`ledgers`)** — Exact `Decimal(15, 4)` opening balances (`is_system` protected)
13. **Bank Accounts (`bank-accounts`)** — Composite FK to `ledger_accounts`, default flag protection
14. **States (`states`)** — GST 2-digit state codes & unique name/code per company
15. **Branches (`branches`)** — Company billing/shipping branches with composite FK to `states` & default flag
16. **HSN Codes (`hsn-codes`)** — Auto-splits GST % into exact `Decimal` CGST/SGST/IGST
17. **SAC Codes (`sac-codes`)** — Auto-splits GST % into exact `Decimal` CGST/SGST/IGST
18. **Terms & Conditions (`terms-and-conditions`)** — Scoped by `documentType` (`PR`, `RFQ`, `PO`, `GRN`, `INV`, `GENERAL`)
19. **Reasons (`reasons`)** — Scoped by `category` (`cancellation`, `rejection`, `return`, `general`)

### D. Frontend Architecture (`purchase_frontend/src/`)

- Runtime Zod validation on `/me` (`bootstrapSchema`), navigation (`navigationSchema`), and access APIs.
- Automatic React Query cache clearing on user/company/`authorityRevision` change; `401` session clear; `403` session invalidation; network-error retry & sign-out recovery (`AuthGuard`, `GuestGuard`).
- Dynamic server-driven `SidebarNavigation`, `HeaderBreadcrumbs`, and `CommandPalette` (`Ctrl+K`).
- Generic `MasterPage` + `ResourcePage` rendering all 19 masters using `/lookup` for dropdowns.

### E. Database Hardening (7 Applied Migrations)

- **Cross-tenant composite FKs:** `(company_id, ref_id) -> target(company_id, id)` on master & accounting relations.
- **`ON DELETE RESTRICT`:** Protects `vouchers`, `voucher_entries`, `account_ledger_entries`, `financial_years`, `financial_periods`, `purchase_*`, `payments`, `goods_receipt_notes`, and `approval_instances` from accidental cascade deletion.
- **Partial Unique Indexes (`WHERE deleted_at IS NULL`):** On all soft-deletable master codes/abbreviations, default flags, `departments`/`states`/`branches`/`terms_and_conditions`/`reasons` names/titles, and `company_users_primary_user`.
- **`CHECK` Constraints:** Non-negative rates/days/amounts/totals, positive padding/conversion factors, GST `0..100%`, `start_date <= end_date`, and single-sided `voucher_entries`.

---

## 3. What Will NOT Be Built (Explicitly Out of Scope)

To keep Purchase ERP focused, clean, and maintainable, **do NOT mix these into the core Purchase/Accounting modules**:

- **Transport / Fleet / Logistics:** Vehicles, tyres, drivers, GPS, routes, diesel/fuel stations, freight/bilty commissions, weighbridges, yard entries.
- **Manufacturing / Quality Lab:** Production BOMs, plant kitting, QC lab test workflows.
- **HRMS / Payroll in Purchase:** Employee attendance, leave, salary policies, shift masters. _(If HR is added later, it must live in an isolated `prisma/schema/hr.prisma` reusing `companies`, `departments`, `users`, `approvals`, `attachments`, `notifications`, and `audit_logs`.)_
- **Client-Owned Authority:** Frontend must never decide tenant selection (`companies[0]`), permissions, or bypass Zod validation.

---

## 4. What Remains to Be Built (Complete Roadmap)

### Phase A — Backend-Driven Metadata Registry (SDUI / Dynamic Config Upgrade)

_Goal: Backend owns form fields, table columns, validation rules, and actions; Frontend is a pure allowlisted orchestrator._

1. **Backend Resource Metadata (`src/core/meta/`):**
   - Extend `defineQueryConfig` / create `defineResourceMeta` combining:
     - `columns[]` (header, field, type, sortable, filterable, format)
     - `fields[]` (name, label, widget type, required, min/max/regex, lookup endpoint, updateable)
     - `actions[]` (create, update, delete, custom workflow actions filtered by `authority.can(...)`)
   - Expose `GET /api/meta/resources/:resource` filtered by `resolveAuthority` and `enabledModules`.
2. **Frontend Generic Engine (`purchase_frontend/src/features/meta/`):**
   - Runtime Zod validation (`resourceMetaSchema`) + dynamic `buildFormZodSchema(fields)`.
   - Closed `COMPONENT_ALLOWLIST` (`text`, `textarea`, `number`, `decimal`, `select`, `async-select`, `switch`, `date`) — unknown widget types are safely blocked.
   - Replace hardcoded `master-definitions.ts` so adding a backend master automatically renders its UI.
   - Cache metadata in React Query keyed by `(resource, companyId, authorityRevision)`.

### Phase B — Remaining Masters (Priority 2 & Conditional Priority 3)

- **Priority 2 (For Indian Payables & Multi-Currency):**
  - `tax-sections`, `tds-natures`, `tds-payee-categories`, `tds-payee-rates` (TDS deduction on Invoices/Payments).
  - `currencies`, `exchange-rates` (if non-INR procurement is enabled).
  - `storage-locations` (warehouse bins for GRN put-away).
- **Priority 3 (Only When Required):**
  - `brands` / `item-makes`, `material-groups`, `packing-types`, `projects`.

### Phase C — Accounting Engine (`src/modules/accounting/`)

_(Database tables already exist in `accounting.prisma`; APIs and triggers must be built together.)_

1. **Financial Years & Periods:** CRUD + `OPEN` / `SOFT_CLOSED` / `CLOSED` lifecycle (`assertOpenFiscalPeriod`).
2. **Vouchers & Double-Entry Posting:**
   - Atomic posting in `runInTransaction` + `withIdempotency`: validate period, accounts, exact `Prisma.Decimal` `SUM(debit) = SUM(credit)` (`assertVoucherBalanced`), write `account_ledger_entries`, mark `posted`.
   - PostgreSQL `BEFORE UPDATE/DELETE` trigger making `posted` vouchers and their entries immutable; corrections use reversal vouchers (`reversal_of_id`).
3. **Accounting Reports:** Trial Balance, Ledger Statement, Day Book, Payable Aging.

### Phase D — Approval Engine (`src/modules/approvals/`)

_(Tables exist in `approvals.prisma`.)_

1. Add `approval_template_versions` so editing a template never mutates in-flight `approval_instances`.
2. Build template/rule configuration APIs, approval inbox (`my-approvals`), approve/reject/delegate actions with `withIdempotency`.

### Phase E — Procurement Workflows (`src/modules/purchase/`)

_(Tables exist in `purchase.prisma`.)_

1. **Lifecycle Modules (`defineLifecycle` + optimistic `version` column for `409` conflict protection):**
   - Purchase Request (`PR`) → Request for Quotation (`RFQ`) → Vendor Quotation (`VQ`) → Purchase Order (`PO` + Amendments) → Goods Receipt Note (`GRN`) → Purchase Invoice (`INV`) → Payment (`PAY`) & Purchase Return (`RET`).
2. **Three-Way Matching:** Traceability `PO Item ↔ GRN Item ↔ Invoice Item` preventing configurable over-receiving and over-invoicing, tracking quantity and price variances.
3. **Historical Snapshots & Tax History:** POs and Invoices must snapshot supplier name, GSTIN, billing/shipping addresses, payment terms, T&Cs, and line tax slabs at issue/posting time.
4. **Cross-Cutting Modules (`common.prisma`):** File `attachments` upload/linking and `notifications` dispatch (`afterCommit`).

---

## 5. Non-Negotiable Architecture & Engineering Rules

1. **Hierarchy of Integrity:** Database constraint → Transaction/service invariant → Application Zod validation → UI validation.
2. **Exact Decimal Math:** Never use JS `Number` for money, quantities, or tax rates; always use `Prisma.Decimal` via `src/shared/utils/money.ts`.
3. **Tenant & Soft-Delete Isolation:** Every tenant table carries `company_id`, uses `tenant-guard.ts` / `lookup.ts` / `executeQuery`, and enforces cross-tenant references via composite FKs `(company_id, ref_id)`.
4. **No Silent History Deletion:** Financial, procurement, and approval history must use `ON DELETE RESTRICT` and reversal/cancellation lifecycles.
5. **No Fake UI:** Never advertise navigation items or pages for unimplemented backend APIs.
6. **Detail References:**
   - [database-design.md](file:///home/swayze/Projects/purchase/backend/docs/database-design.md) — Current schema, partial indexes, and ERD.
   - [database-invariants.md](file:///home/swayze/Projects/purchase/backend/docs/database-invariants.md) — Mandatory DB contracts (current + future).
   - [foreign-key-delete-policy.md](file:///home/swayze/Projects/purchase/backend/docs/foreign-key-delete-policy.md) — `ON DELETE` matrix.
   - [database-hardening-audit.md](file:///home/swayze/Projects/purchase/backend/docs/database-hardening-audit.md) — Audit log & architectural evaluations (RBAC arrays, RLS).
   - [SKILL.md](file:///home/swayze/Projects/purchase/backend/.claude/skills/purchase-backend-conventions/SKILL.md) — Backend coding standards.
