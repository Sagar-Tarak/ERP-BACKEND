---
name: purchase-backend-conventions
description: Coding taste, architectural standards, module templates, and canonical shared helpers for the Purchase ERP backend. Read before creating, modifying, or reviewing any module, route, service, schema, or shared helper.
---

Read `.claude/skills/purchase-backend-conventions/SKILL.md` and `docs/PROJECT-BLUEPRINT.md` (single source of truth for what is built, out of scope, and planned).

## Core Philosophy: Simple, Flat, Production-Grade

Write code that a senior engineer can read in **one glance**:
- **Early returns over nested blocks:** Guard invalid/missing cases at the top and throw `AppError`; keep the happy path unindented (max 2 levels of nesting).
- **Tables over `if/else` chains:** Prefer lookup maps or data arrays (`ACCOUNT_SETTINGS_CHECKS`, `VALUE_PARSERS`, `STATIC_PRISMA_ERRORS`) over repeated conditionals.
- **No pass-through wrappers:** Never wrap a module in a 1:1 class or helper that adds indirection without behavior.
- **No manual `mapX()` boilerplate:** Prisma models are `camelCase`; use `serializeRow` / `serializeRows` for `Decimal` -> `string` conversion.
- **Comment *why*, not *what*:** Skip obvious comments and decorative `// ─── Section ───` banners. Only comment invariants (concurrency, accounting rules, ordering).
- **Keep files focused (<200 lines):** Split multi-domain services (e.g., `companies.service.ts` + `company-members.service.ts` + `company-invitations.service.ts`, `suppliers.service.ts` + `supplier-subresources.service.ts`).

---

## Module Layouts

### Master Module (5-6 files)
```text
src/modules/masters/<name>/
├── <name>.routes.ts        # auth, permission, auditMutations, validateParams/Query/Body
├── <name>.controller.ts    # thin 3-5 line dispatchers
├── <name>.schema.ts        # Zod create/update schemas
├── <name>.query.config.ts  # defineQueryConfig for executeQuery
└── <name>.service.ts       # business rules + Prisma writes inside runInTransaction
```

### Process / Workflow Module (PR, RFQ, PO, GRN, Invoice, Payment, Return)
```text
src/modules/purchase/<name>/
├── <name>.routes.ts        # requirePermission + requireFeature + validation + auditMutations
├── <name>.controller.ts    # thin dispatchers
├── <name>.schema.ts        # Zod create/update/action schemas
├── <name>.query.config.ts  # defineQueryConfig
├── <name>.lifecycle.ts     # defineLifecycle(STATES, ACTIONS) — race-safe transitions
├── <name>.calculator.ts    # pure Prisma.Decimal math (zero DB imports, 100% unit-tested)
└── <name>.service.ts       # runInTransaction + lifecycle + fiscal-guard + idempotency + afterCommit
```

---

## Canonical Shared Helpers (Never Reimplement)

| Concern | Use This | Never Do This |
|---|---|---|
| Environment | `env` in `src/config/env.ts` | `process.env.*` directly |
| DB client | `prisma` in `src/db/prisma.ts` | Creating new `PrismaClient` instances |
| Transactions | `runInTransaction(tx => ...)` in `src/db/after-commit.ts` | Raw `prisma.$transaction(...)` |
| Post-commit work | `afterCommit(() => ...)` in `src/db/after-commit.ts` | Sending emails/audit logs before commit |
| Request validation | `validateBody`, `validateQuery`, `validateParams` + `idParamSchema` / `paramsSchema` | `parseBody` in controllers or inline `z.object({ id })` |
| Auth & permissions | `requireAuth`, `requireCompany`, `requirePermission(...)` | Hardcoding `requireRole(...)` for permission-backed actions |
| Feature flags | `requireFeature(key)` in `src/middleware/feature.ts` | Checking `plans`/`companyFeatureOverrides` in services |
| HTTP responses | `ok`, `created`, `paginated`, `fail` in `src/shared/http/response.ts` | Raw `res.status(...).json({ error })` |
| Errors | `AppError.badRequest/notFound/conflict/forbidden` | Returning `null` for 404s |
| Tenant checks | `findTenantRecordOrThrow`, `softDeleteTenantRecord`, `assertBelongsToCompany`, `assertAllBelongToCompany`, `assertUserInCompany`, `assertUniqueInCompany`, `clearDefaultFlag` | Hand-rolling `findFirst({ where: { id, companyId, deletedAt: null } })` |
| List queries | `executeQuery` in `src/shared/db/query-engine.ts` + `*.query.config.ts` | Manual `contains` search, `orderBy`, `count`, or pagination |
| Decimal serialization | `serializeRow` / `serializeRows` in `src/shared/db/serialize.ts` | Writing manual `mapX(row)` functions |
| Code generation | `generateNextCode` / `generateBatchCodes` in `src/shared/engines/code-generator.ts` | Incrementing counters manually |
| Business dates | `getBusinessDateParts` / `businessDateString` in `src/shared/utils/document-date.ts` | Server-local `date.getFullYear()` / `date.getMonth()` |
| Money & quantities | `toDecimal`, `sumDecimals`, `calculateLineAmounts`, `convertCurrencyExact`, `assertVoucherBalanced` in `src/shared/utils/money.ts` | JS `Number` math or rounding amounts |
| Fiscal period lock | `assertOpenFiscalPeriod` in `src/shared/db/fiscal-guard.ts` | Posting stock/vouchers without checking locked/closed periods |
| Posting idempotency | `withIdempotency` in `src/shared/db/idempotency.ts` | Unprotected financial/stock confirmation endpoints |
| State machines | `defineLifecycle` in `src/shared/lifecycle/lifecycle.ts` | Scattered `if (status !== ...)` checks |

---

## Non-Negotiable ERP Invariants

1. **Exact `Prisma.Decimal` Math (Zero Rounding):**
   All quantities, unit prices, discounts, taxes, exchange rates, and voucher entries must use `Prisma.Decimal` via `src/shared/utils/money.ts`. Never round amounts.
2. **Race-Safe State Transitions:**
   In process modules, check `lifecycle.assert(action, currentStatus)` and perform conditional writes (`updateMany({ where: { id, companyId, status: { in: lifecycle.fromStates(action) } } })`); throw `lifecycle.conflict(action)` if `count !== 1`.
3. **Tenant & Soft-Delete Isolation:**
   Every tenant-owned query/mutation must scope by `companyId` and (when soft-deletable) `deletedAt: null`.
4. **Prisma Multi-File Schema & DB Invariants:**
   Models live in `prisma/schema/*.prisma` with `camelCase` model/field names and `@map` / `@@map` to `snake_case` Postgres identifiers. Always run `./node_modules/.bin/prisma generate` after schema edits and never modify applied migrations in `prisma/migrations/`.
   **Single Source of Truth for DB Design:** Before adding tables, FKs, or new modules (`purchase`, `accounting`, `approvals`, `hr`), read `docs/database-invariants.md`, `docs/foreign-key-delete-policy.md`, and `docs/database-hardening-audit.md`.

---

## Standard Controller & Route Shape

**Route (`*.routes.ts`):**
```ts
router.use(requireAuth, requireCompany, auditMutations("items"));
router.get("/", validateQuery(listQuerySchema), controller.list);
router.get("/:id", validateParams(idParamSchema), controller.getById);
router.post("/", requirePermission("masters:inventory:write"), validateBody(schema.createItemSchema), controller.create);
router.put("/:id", validateParams(idParamSchema), requirePermission("masters:inventory:write"), validateBody(schema.updateItemSchema), controller.update);
router.delete("/:id", validateParams(idParamSchema), requirePermission("masters:inventory:delete"), controller.remove);
```

**Controller (`*.controller.ts`):**
```ts
export async function list(_req: Request, res: Response) {
  const { rows, meta } = await service.listItems(res.locals.companyId, res.locals.validatedQuery);
  paginated(res, rows, meta);
}

export async function update(req: Request, res: Response) {
  const record = await service.updateItem(res.locals.companyId, res.locals.validatedParams.id, req.body);
  ok(res, record);
}
```
Notice: zero `parseBody`, zero `as` casts, zero `String(res.locals.validatedParams?.id)`.

---

## Verification Checklist

Before completing any task:
1. `./node_modules/.bin/tsc --noEmit` passes with `0` errors.
2. `./node_modules/.bin/prisma validate` passes.
3. `bun test` passes (add unit tests for any new `*.calculator.ts`, `*.lifecycle.ts`, or shared utility).
