# Purchase backend

**Single Source of Truth:** See [PROJECT-BLUEPRINT.md](file:///home/swayze/Projects/purchase/backend/docs/PROJECT-BLUEPRINT.md) for the complete project scope, implemented modules, out-of-scope boundaries, roadmap, and architecture rules.

Bun, Express 5, Prisma 7, PostgreSQL, and Better Auth.

Set `DATABASE_URL` and `BETTER_AUTH_SECRET` in `.env`. Optional settings: `PORT`, `FRONTEND_URL`, `NODE_ENV`, `LOG_LEVEL`, and one-time backfill `SUPER_ADMIN_EMAILS`.

```sh
bun install
bun run db:generate
bun run db:migrate
bun run db:seed
bun run dev
```

Useful commands:

```sh
bun run db:format       # Format Prisma schema files
bun run db:validate     # Validate Prisma schema and datasource
bun run db:generate     # Generate Prisma client
bun run db:migrate:dev  # Create and apply development migration
bun run db:migrate      # Apply committed migrations
bun run db:status       # Show migration status
bun run db:seed         # Run idempotent development seed (NODE_ENV=development only)
bun run db:studio       # Open Prisma Studio
bun run db:reset        # Destructive: reset database and migrations
bun run verify          # Format, schema, typecheck, and tests
```

## Enterprise Access-Management Architecture

### Authorization Invariants

- **Single Central Resolver (`src/core/access/resolve-authority.ts`):** All API guards (`requirePermission`, `requireAnyPermission`), `/api/me`, `/api/navigation/me`, access previews (`POST /api/companies/:id/access/preview`), and delegation checks (`assertDelegation`) use `resolveAuthority`.
- **Fail-Closed Catalog:** Unknown modules and unknown permission keys are always denied.
- **Database-Backed Platform Admin:** `platformAdmins.isSuperAdmin` is the sole source of super-admin authority. `SUPER_ADMIN_EMAILS` is never read at runtime (used only by `bun run db:backfill-platform-admins`).
- **Platform vs. Tenant Separation:** Super-admin privilege grants platform administration routes (`/api/platform/*`, `/api/companies/:id/access*`) only and never grants tenant business permissions or bypasses tenant isolation.

### Tenant Resolution & Primary-Company Behavior

- **Backend-Owned Context:** `loadAuthority` resolves the active `companyUsers` membership for active companies. Client headers (`x-company-id`) or query parameters (`companyId`) can never switch tenants; mismatched values return HTTP 403.
- **Primary Company Requirement:** A user with a single active membership uses that membership automatically. A user with multiple active memberships must have `isPrimary = true` assigned by a platform administrator; otherwise `requireCompany` returns HTTP 409 (`contextError` in `/api/me`).
- **Cross-Company Protection:** Member updates and lookups scope strictly by `companyId` (and `deletedAt: null` where soft-deletable).

### Module Entitlements & Permission Dependencies

- **Module Entitlements (`companies.enabledModules`):** Separate from billing/plans and feature flags. Empty `enabledModules` means zero business permissions. Disabled modules block all owned permissions, including direct grants.
- **Explicit Denials & Dependencies:** `companyUsers.directDenials` overrides role grants. `resolveAuthority` runs a fixed-point loop so denying a prerequisite (e.g. `masters:read`) removes all dependent permissions (e.g. `masters:inventory:write`).
- **Scoped Lookups:** Dropdown lookups use `/masters/<resource>/lookup` guarded by `requireAnyPermission(["masters:lookup", "masters:read"])`, returning narrow active records without requiring full-page `masters:read`.

### Delegation, Revisions & Audit

- **Delegation Limits:** Non-platform actors (`members:manage`) cannot grant roles whose effective permissions exceed their own authority, and only an `owner` can manage or assign the `owner` role. The last active `owner` cannot be demoted or deactivated.
- **Revision Concurrency:** Policy and member access updates claim `companies.authorityRevision` inside a transaction and return HTTP 409 on stale writes.
- **Durable Audit:** Every policy, module, role, and member access mutation writes a tenant-scoped `auditLogs` record (`tableName: "access_policy"`).
- **Multi-Instance Cache Requirements:** No in-memory cross-request authority cache is used; authority is loaded per request in a `RepeatableRead` transaction. If a shared cache (e.g. Redis) is added later, cache keys must include `(userId, companyId, authorityRevision)` and invalidate on revision increment.

## Extending the System

- **Add a Module:** Add the key/label to `ACCESS_MODULES` in `src/core/access/access-catalog.ts` and `AccessModule` in `src/core/access/access.types.ts`.
- **Add a Permission:** Add the domain/action to `domains` in `src/core/access/access-catalog.ts` (with `dependencies` if non-read/lookup), and update `DEFAULT_ROLE_PERMISSIONS` in `src/config/permissions.ts` if default roles should receive it.
- **Add Navigation:** Add the node to `NAVIGATION` in `src/config/navigation.ts` and register the destination in `purchase_frontend/src/features/auth/api/navigation.api.ts` and `purchase_frontend/src/app/router.tsx`.
- **Add a Master Resource:** Create `src/modules/masters/<name>/` (`routes`, `controller`, `schema`, `query.config`, `service` with `lookup` via `listTenantLookup` and `getById` via `findTenantRecordOrThrow`), mount it in `src/routes/api.routes.ts`, and add its definition to `purchase_frontend/src/features/masters/master-definitions.ts` and `MASTER_KEYS`.

## Deployment Order & Procurement Scope

1. Run `bun run db:migrate`.
2. For existing deployments, set `SUPER_ADMIN_EMAILS` and run `bun run db:backfill-platform-admins` once.
3. Deploy backend, then frontend.
4. In development only, run `bun run db:seed`.

**Procurement Scope Limitation:** Procurement workflow APIs (PR, RFQ, PO, GRN, Invoice, Payment, Approval, Export) under `src/modules/purchase` and `src/modules/accounting` are not yet implemented; only Prisma schemas and access-catalog permission definitions exist. No procurement workflow pages or navigation items are advertised in the UI.
