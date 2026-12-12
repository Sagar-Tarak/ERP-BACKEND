# Purchase ERP — SaaS Product Specification

> **Stack:** Bun + Express + Drizzle ORM + PostgreSQL + better-auth

---

## 1. Product Overview

A **multi-tenant SaaS** purchase management module (ERP-grade) where each **company** is an isolated tenant. The platform operator manages feature access via **feature flags** per plan/tenant. All purchase data is scoped to a company.

---

## 2. Multi-Tenancy Model

```
Platform (SaaS Operator)
    └── Companies (Tenants)
            └── Users (with roles)
                    └── All purchase data
```

- Every tenant-scoped table has a `company_id` column
- Row-level isolation enforced at the application layer
- Subdomain-based routing: `acme.yourapp.com` → `company.slug = acme`
- Single shared database (schema-per-tenant not needed at this scale)

---

## 3. SaaS Platform Layer

### 3.1 Plans & Subscriptions

| Table                  | Purpose                                             |
| ---------------------- | --------------------------------------------------- |
| `plans`                | Subscription tiers (Free, Starter, Pro, Enterprise) |
| `plan_features`        | Which features are included per plan                |
| `subscriptions`        | Which plan a company is on                          |
| `subscription_history` | Audit log of plan changes                           |

### 3.2 Feature Flags

| Table                       | Purpose                                                                                 |
| --------------------------- | --------------------------------------------------------------------------------------- |
| `features`                  | Master list of all features (e.g. `rfq_enabled`, `multi_currency`, `approval_workflow`) |
| `company_feature_overrides` | Per-company overrides (enable/disable regardless of plan)                               |

### 3.3 Platform Administration

| Table             | Purpose                                            |
| ----------------- | -------------------------------------------------- |
| `platform_admins` | Super-admin users (not company-scoped)             |
| `audit_logs`      | Full audit trail of all actions across all tenants |

---

## 4. Company / Tenant Layer

### 4.1 Company

| Field             | Type    | Notes                              |
| ----------------- | ------- | ---------------------------------- |
| id                | text    | PK                                 |
| name              | text    | Company display name               |
| slug              | text    | Unique, used for subdomain routing |
| logo              | text    | URL                                |
| email             | text    | Primary contact email              |
| phone             | text    |                                    |
| address           | text    |                                    |
| default_currency  | text    | ISO 4217 (e.g. INR, USD)           |
| timezone          | text    | e.g. Asia/Kolkata                  |
| fiscal_year_start | text    | e.g. `04-01` (April 1)             |
| is_active         | boolean |                                    |

### 4.2 Company Users & Roles

Roles in the purchase module:

| Role               | Permissions               |
| ------------------ | ------------------------- |
| `owner`            | Full access + billing     |
| `admin`            | Full access               |
| `purchase_manager` | Approve PR, PO, Invoice   |
| `purchase_officer` | Create PR, RFQ, PO        |
| `store_keeper`     | Create & confirm GRN      |
| `accounts`         | Manage Invoice & Payments |
| `viewer`           | Read-only                 |

---

## 5. Master Data Layer

### 5.1 Currencies

- Code (ISO 4217), name, symbol, decimal places
- Company picks default; each document stores its own currency + exchange rate

### 5.2 Units of Measure (UOM)

- System defaults + company-specific
- Types: weight, volume, length, quantity, time, other
- UOM conversions table for automatic conversion

### 5.3 Tax Rates

- Company-scoped
- Types: percentage, fixed
- Supports GST, VAT, etc.
- Tax groups (combine multiple tax rates, e.g. CGST + SGST)

### 5.4 Warehouses / Locations

- Company-scoped
- Multiple warehouses per company
- Used as delivery location on PO and GRN

### 5.5 Item Categories

- Hierarchical (parent → child)
- Company-scoped

### 5.6 Items (Product/Service Master)

- type: `product` | `service` | `asset`
- Linked to category, UOM, default tax rate
- Tracks last purchase price
- Can be active/inactive
- Supplier-item mapping (which suppliers supply which items)

### 5.7 Suppliers (Vendor Master)

- Company-scoped
- Multiple contacts per supplier
- Multiple addresses (billing, shipping)
- Payment terms, credit limit
- Performance rating (auto-calculated from PO history)
- Blacklist flag + reason

---

## 6. Purchase Workflow

```
[PR] → Approval → [RFQ] → Vendor Quotes → Compare → [PO] → Approval → [GRN] → [Invoice] → 3-way match → [Payment]
```

### 6.1 Purchase Request (PR)

- Internal request to purchase items
- Status: `draft` → `submitted` → `approved` / `rejected` → `converted` / `cancelled`
- Priority: low, medium, high, urgent
- Multi-item line items
- Goes through approval workflow

### 6.2 Request for Quotation (RFQ)

- Can be created from PR or standalone
- Sent to multiple suppliers
- Has a submission deadline
- Status: `draft` → `sent` → `closed` / `cancelled`
- Each invited vendor has their own status

### 6.3 Vendor Quotations

- Supplier responds to RFQ
- Line-item level pricing, taxes, discounts
- Valid-until date
- Comparison view (best price, best delivery)
- Status: `received` → `under_review` → `accepted` / `rejected`

### 6.4 Purchase Order (PO)

- Created from vendor quotation or directly
- Status: `draft` → `approved` → `sent` → `acknowledged` → `partially_received` → `received` → `closed` / `cancelled`
- Multi-currency with exchange rate
- 3-way match tracking (PO qty vs GRN qty vs Invoice qty)
- Amendment history (PO revisions)

### 6.5 Goods Receipt Note (GRN)

- Records physical receipt of goods
- Partial receipts allowed (multiple GRNs per PO)
- Quality check: accepted qty + rejected qty + rejection reason
- Status: `draft` → `confirmed` / `cancelled`
- Links to PO and warehouse

### 6.6 Purchase Invoice

- Linked to PO and/or GRN
- 3-way match validation (auto-flag discrepancies)
- Status: `draft` → `pending` → `approved` → `partially_paid` → `paid` → `overdue` / `cancelled`
- Due date with overdue tracking

### 6.7 Payments

- Multiple payments per invoice (partial payments)
- Methods: bank_transfer, cheque, cash, online, other
- Currency + exchange rate
- Reference number (bank/cheque)
- Status: `pending` → `completed` / `failed` / `cancelled`

---

## 7. Approval Workflow Engine

### Design

- **Approval Templates**: reusable workflows assigned per document type
- **Approval Steps**: ordered steps, each with one or more approvers
- **Approval Rule**: conditional (e.g. amount > 50,000 → require manager)
- **Approval Instance**: created when a document is submitted
- **Approval Actions**: each approver's action (approve/reject/delegate)

### Tables

| Table                     | Purpose                                           |
| ------------------------- | ------------------------------------------------- |
| `approval_templates`      | Named reusable workflow (e.g. "PO Approval > 1L") |
| `approval_template_steps` | Ordered steps in a template                       |
| `approval_step_approvers` | Who approves each step (user or role)             |
| `approval_rules`          | Conditions that determine which template to apply |
| `approval_instances`      | One per document submitted for approval           |
| `approval_instance_steps` | State of each step in a live instance             |
| `approval_actions`        | Approve / Reject / Delegate actions taken         |

---

## 8. Feature Flags Reference

| Feature Key           | Description                       | Available From |
| --------------------- | --------------------------------- | -------------- |
| `rfq_enabled`         | Request for Quotation module      | Starter        |
| `multi_currency`      | Multi-currency on documents       | Pro            |
| `approval_workflow`   | Configurable approval chains      | Starter        |
| `vendor_portal`       | Supplier self-service portal      | Pro            |
| `budget_control`      | Budget limits on PRs              | Pro            |
| `recurring_po`        | Auto-generate repeat POs          | Enterprise     |
| `api_access`          | REST API access                   | Pro            |
| `custom_fields`       | Add custom fields to any document | Enterprise     |
| `audit_log`           | Full audit trail                  | Starter        |
| `email_notifications` | Email alerts on status changes    | Starter        |
| `advanced_reports`    | Analytics & spend reports         | Pro            |
| `data_export`         | CSV/PDF export                    | Starter        |

---

## 9. Schema File Structure

```
src/db/schema/
├── auth.ts          # better-auth tables (users, sessions, accounts, verifications)
├── platform.ts      # plans, features, feature flags, platform admins, audit logs
├── tenants.ts       # companies, company_users
├── masters.ts       # suppliers, items, categories, UOM, warehouses, currencies, taxes
├── purchase.ts      # PR, RFQ, PO, GRN, Invoice, Payment
├── approvals.ts     # approval templates, instances, actions
└── index.ts         # barrel re-export (app use only, not drizzle.config)
```

---

## 10. Numbering Convention (per company)

Each document type auto-increments per company:

- PR: `PR-2024-00001`
- RFQ: `RFQ-2024-00001`
- PO: `PO-2024-00001`
- GRN: `GRN-2024-00001`
- INV: `INV-2024-00001`
- PAY: `PAY-2024-00001`

---

## 11. Audit & Compliance

- Every document tracks: `created_by`, `updated_by`, `created_at`, `updated_at`
- Soft deletes via `deleted_at` on master data
- `audit_logs` table captures all create/update/delete events across all tables
- Immutable financial records (invoices/payments never hard deleted)

---

## 12. Open Questions / Decisions Needed

- [ ] Budget module: should PRs have budget validation against a cost center/department budget?
- [ ] Inventory integration: should GRN update stock levels, or is this purely a purchase module?
- [ ] Vendor portal: should suppliers have their own login to view RFQs and submit quotes?
- [ ] Email notifications: which events trigger emails (PR submitted, PO approved, etc.)?
- [ ] Custom fields: needed from day 1 or can be added later?
