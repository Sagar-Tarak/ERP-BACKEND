# Feature Module Conventions

Keep each feature's business rules and configuration together. Shared infrastructure handles authentication, tenant isolation, validation, query execution, transactions, and audit logging.

**Abstraction rule:** Only extract shared helpers when multiple modules share identical transport/plumbing mechanics and no business rules are hidden. Never force generic CRUD onto state machines, approvals, posting, or financial workflows.

## Simple masters

A simple master owns:
- `<feature>.schema.ts` — Zod create/update schemas and inferred input types
- `<feature>.query.config.ts` — `QueryConfig` allowlist for search, filter, sort, and default order
- `<feature>.meta.ts` — UI/form/column metadata via `defineResourceMeta`
- `<feature>.service.ts` — Tenant-scoped business rules, uniqueness/hierarchy checks, and `executeQuery` / `listTenantLookup` (use `createMasterService` only when standard CRUD fits; write explicit functions when custom checks or transactions are needed)
- `<feature>.controller.ts` — Use `createMasterController` for standard `list` (`paginated`), `lookup`, `getById`, `create`, `update`, `remove`; add explicit handlers only for sub-resources or custom actions
- `<feature>.routes.ts` — Use `createMasterRouter` when standard endpoints fit; mount extra sub-routes explicitly when needed (e.g., `suppliers`, `uom`, `taxes`)

Every master `list` handler MUST return `{ rows, meta }` via `paginated(res, rows, meta)` so frontend `listPage` pagination metadata (`total`, `hasNextPage`) is consistent across all masters.

Registration checklist for a new master:
1. Mount route in `src/routes/api.routes.ts`
2. Register metadata in `src/core/meta/resource-registry.ts`
3. Add navigation entry in `src/config/navigation.ts`
4. Add create/update schemas to `src/core/meta/meta-contract.test.ts`
5. Add unit/integration tests for master-specific rules and tenant boundaries

## Purchase documents & complex workflows

Use feature-local files for routes, controller, service, schema, query configuration, and metadata, plus:
- `<feature>.lifecycle.ts` — Action-keyed state machine using `defineLifecycle` (`src/shared/lifecycle/lifecycle.ts`) so server guards, conditional SQL `WHERE` transitions, and UI capabilities share one source of truth
- `<feature>.calculator.ts` (when needed) — Pure `Prisma.Decimal` line/tax/total calculations (`src/shared/utils/money.ts`)

Rules for purchase & accounting workflows:
- **Never** use `createMasterRouter`, `createMasterController`, or `createMasterService` for document transitions, approvals, or posting.
- Keep transaction orchestration in `<feature>.service.ts` using `runInTransaction`.
- Validate all tenant-owned references inside the transaction (`assertBelongsToCompany`).
- Keep reads and conditional status writes inside the same transaction to prevent race conditions.
- Use `executeIdempotent` (`src/shared/db/idempotency.ts`) for commands that could cause duplicate financial or stock effects on retry.
- Enforce fiscal period locks via `assertFiscalPeriodOpen` (`src/shared/db/fiscal-guard.ts`) on accounting/posting paths.

## Frontend feature structure

- Standard masters use backend-driven `MasterPage` (`src/features/masters/MasterPage.tsx`) + allowlisted registration in `src/features/meta/component-allowlist.ts` and `src/app/router.tsx`.
- Custom/complex pages follow the 4-file flat feature convention (`*.types.ts`, `*.api.ts`, `*-config.tsx`, `*Page.tsx`) using `createCrudHooks` and `ResourcePage`, keeping business/workflow actions explicit.

## Verification

- Backend: `bun run format:check`, `bun run db:validate`, `bun run typecheck`, `bun test`, `git diff --check`
- Frontend: `bun run format:check`, `bun run typecheck` (or `tsc --noEmit -p tsconfig.app.json` if `.tsbuildinfo` is read-only), `bun run lint`, `bun test`, `bun run build`, `git diff --check`
- Database-backed behavior (concurrency, composite FKs, partial unique indexes) must be verified with database-backed tests, not unit tests alone.

## Company workflow policy

`companies.workflow_config` stores the validated workflow policy. A null value uses defaults and preserves legacy parent-module entitlements. Saving entitlements stores the policy and enables explicit sub-module selection. This schema change requires an operator-run `bun run db:push` after reviewing the target database; no migration is included. PR submission enforces its approval setting. Other rules are configuration for future modules and must be enforced when those modules are implemented.
