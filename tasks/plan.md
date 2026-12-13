# Implementation Plan: Enterprise Access Architecture

## Deployment

1. Run `bun run db:migrate`.
2. For existing deployments, set `SUPER_ADMIN_EMAILS` to existing administrator emails and run `bun run db:backfill-platform-admins` once.
3. Deploy backend, then frontend.
4. In development only, run `bun run db:seed`.

Runtime authorization never reads the email allowlist or static defaults. Access writes use `authorityRevision` and audit records. Stale writes return HTTP 409. Shared cache is intentionally absent; multi-instance caching needs revision invalidation keyed by `authorityRevision`.

## Overview

Build a scalable access platform where code defines modules, permissions, dependencies, and navigation; database stores company entitlements and assignments; one backend authority resolver drives APIs and frontend navigation.

## Architecture Decisions

- Permission and navigation catalogs remain code-defined and versioned (`src/core/access/access-catalog.ts`, `src/config/navigation.ts`).
- Company module entitlement (`companies.enabledModules`) is separate from user authorization, plans, and feature flags.
- Role grants (`companyAccessRoles`) and member denials (`companyUsers.directDenials`) are separate records.
- Backend authority resolution (`resolveAuthority` + `loadAuthority`) is the security source of truth.
- Frontend receives effective navigation and renders allowlisted registered components only.
- Super-admin status comes from `platformAdmins`, not an email allowlist.
- Access changes increment `authorityRevision` and create durable `auditLogs` records.

## Task List

### Phase 1: Foundation

- [x] Add typed module and permission catalog.
- [x] Add database-backed platform super-admin resolution.
- [x] Add company module entitlement model.
- [x] Add role permission model and member denials/primary assignment.
- [x] Add one effective-authority resolver.
- [x] Add resolver and middleware tests.

### Phase 2: API and enforcement

- [x] Replace static middleware permissions with authority resolver.
- [x] Add Super Admin module, role, member, preview, and audit APIs.
- [x] Add revision-based concurrency and durable audit records.
- [x] Generate navigation from effective authority.
- [x] Add narrow `/lookup` endpoints and `GET /:id` reads across all 13 master modules.

### Phase 3: Frontend

- [x] Add Super Admin access-management screens (`CompanyAccessTab.tsx`).
- [x] Add module-aware route registry and navigation schema validation.
- [x] Add all 13 master route consumers with scoped `/lookup` fetchers.
- [x] Add loading, network-error vs 403 handling, and access-revision refresh states.

### Phase 4: Procurement Workflows (Deferred)

- [ ] Implement `src/modules/purchase` and `src/modules/accounting` workflow APIs (PR, RFQ, PO, GRN, Invoice, Payment, Approval, Export).

## Checkpoints

- Phase 1: schema, typecheck, and authority tests pass.
- Phase 2: API guards, master lookups, and navigation return identical effective access.
- Phase 3: Super Admin can assign access, preview effective authority, and verify enforcement.
