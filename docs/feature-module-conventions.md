# Feature Module Conventions

Keep each feature's business rules and configuration together. Shared infrastructure handles authentication, tenant isolation, validation, query execution, transactions, and audit logging.

## Simple masters

A simple master has a schema, service, controller, query configuration, metadata, and routes. Use `createMasterRouter` when the standard list, lookup, get, create, update, and delete endpoints fit the resource. Pass explicit permission keys, schemas, handlers, and audit table; do not derive authority from the frontend.

Register the resource in the API router, metadata registry, backend navigation, and frontend navigation allowlist. Add the create/update schema to the metadata contract tests. Include tests for behavior specific to the master and for tenant boundaries.

`brands` and `tax-sections` demonstrate this convention. Masters with special routes or lifecycle rules may use explicit routers and services.

## Purchase documents

Use the same feature-local naming for routes, service, schema, query configuration, and metadata. Add lifecycle or calculator files when needed. The service owns transaction orchestration; lifecycle rules and exact Decimal calculations belong in their respective feature files. Do not use a master CRUD router for posting, approvals, or document transitions.

Every document operation must validate tenant-owned references and enforce permissions on the server. Keep reads and conditional writes for a transition inside the same transaction. Use idempotency where a repeated command could create a duplicate financial or stock effect.

## Verification

Run backend formatting, Prisma validation, typecheck, tests, and `git diff --check`. For frontend changes also run typecheck, lint, tests, build, and `git diff --check`. Database-backed tests are required for concurrency, composite foreign keys, and uniqueness behavior; unit tests cannot prove those properties.
