# Purchase ERP Backend

Bun + Express 5 + Prisma 7 + PostgreSQL + Better Auth + Zod.
Entry: `src/server.ts` -> `src/app.ts` -> `src/routes/api.routes.ts`.

## Project Skill (Read Before Writing Code)

Read `.claude/skills/purchase-backend-conventions/SKILL.md` before adding or refactoring any module, route, service, or database helper.

## Non-Negotiable Rules

1. **Keep it flat and glanceable:** Use early returns, shallow nesting (max 2 levels), and data tables/maps instead of long `if/else` chains. No pass-through wrappers, no manual `mapX()` row mappers, no decorative banner comments.
2. **Exact `Prisma.Decimal` only (no rounding):** Use `src/shared/utils/money.ts` (`toDecimal`, `sumDecimals`, `calculateLineAmounts`, `assertVoucherBalanced`). Never use JS `Number` for money or quantities, and never round amounts.
3. **Reuse canonical shared helpers:**
   - Env: `src/config/env.ts` (never read `process.env` elsewhere)
   - DB & transactions: `runInTransaction` + `afterCommit` (`src/db/after-commit.ts`)
   - Validation: `validateBody`, `validateQuery`, `validateParams`, `idParamSchema`, `paramsSchema` on routes (`src/shared/validation/`)
   - Auth & features: `requireAuth`, `requireCompany`, `requirePermission`, `requireFeature`
   - Tenant & fiscal guards: `src/shared/db/tenant-guard.ts`, `src/shared/db/fiscal-guard.ts`, `src/shared/db/idempotency.ts`
   - Lists & serialization: `executeQuery` (`src/shared/db/query-engine.ts`) + `serializeRow`/`serializeRows` (`src/shared/db/serialize.ts`)
   - Codes & dates: `generateNextCode`/`generateBatchCodes` (`src/shared/engines/code-generator.ts`) and `src/shared/utils/document-date.ts`
4. **Prisma multi-file schema:** Edit `prisma/schema/*.prisma` (never edit applied files in `prisma/migrations/`). Keep models/fields `camelCase` with `@map` / `@@map` preserving `snake_case` Postgres names.
5. **Verification gate:** Run `./node_modules/.bin/tsc --noEmit`, `./node_modules/.bin/prisma validate`, and `bun test` before finishing any change.
