# Backend conventions

Use Bun, Express 5, Prisma 7, PostgreSQL, Better Auth, and Zod. Start at `src/server.ts`; routes are mounted in `src/app.ts`. Use `src/config/env.ts` for environment settings and `src/db/prisma.ts` for database access.

Modules use `.routes.ts`, `.controller.ts`, `.schema.ts`, and `.service.ts`. Routes validate bodies, queries, and params with shared middleware and authorize writes with named permissions. Controllers dispatch to services and return the shared HTTP response envelope. Services enforce company scope, soft deletes, and transaction boundaries. Prisma model and field names use camelCase with `@map` and `@@map` preserving PostgreSQL names. Keep response fields camelCase and preserve decimal strings where the API already returns them.

The `/health` endpoint probes PostgreSQL. Auth routes use rate limits and security headers. Tenant routes can use `requireFeature` for plan entitlements. Company and master route writes record audit events.

Run `bun run typecheck`, `bun run db:status`, and `bun test` before shipping. Change database schema through `prisma/schema.prisma` and `bun run db:migrate:dev`; do not edit applied migrations.
