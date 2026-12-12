# Purchase backend

Bun, Express 5, Prisma 7, PostgreSQL, and Better Auth.

Set `DATABASE_URL` and `BETTER_AUTH_SECRET` in `.env`. Optional settings: `PORT`, `FRONTEND_URL`, `NODE_ENV`, `LOG_LEVEL`, and comma-separated `SUPER_ADMIN_EMAILS`.

```sh
bun install
bun run db:generate
bun run db:migrate
bun run dev
```

Run `bun run typecheck`, `bun run db:status`, and `bun test` before shipping. Prisma schema and migrations live in `prisma/`. Add schema changes with `bun run db:migrate:dev`. Modules follow routes, controller, schema, service structure; tenant routes require `x-company-id`.

Prisma identifiers are camelCase; `@map` and `@@map` retain existing PostgreSQL column and table names. Route middleware validates request bodies, query parameters, and path parameters. `GET /health` checks database connectivity. Auth routes have security headers and rate limiting.
