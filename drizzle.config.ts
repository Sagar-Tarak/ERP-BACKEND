
import 'dotenv/config';
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  out: './drizzle',
  schema: [
    './src/db/schema/auth.ts',
    './src/db/schema/platform.ts',
    './src/db/schema/tenants.ts',
    './src/db/schema/masters.ts',
    './src/db/schema/accounting.ts',
    './src/db/schema/purchase.ts',
    './src/db/schema/approvals.ts',
    './src/db/schema/common.ts',
  ],
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
});
