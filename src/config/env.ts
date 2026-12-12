import "dotenv/config";
import { z } from "zod";

const schema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  DATABASE_URL: z
    .url()
    .refine(
      (value) => /^postgres(ql)?:/.test(value),
      "Expected a PostgreSQL URL",
    ),
  FRONTEND_URL: z.url().default("http://localhost:5173"),
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
    .default("info"),
  SUPER_ADMIN_EMAILS: z
    .string()
    .default("")
    .transform(
      (value) =>
        new Set(
          value
            .split(",")
            .map((email) => email.trim().toLowerCase())
            .filter(Boolean),
        ),
    ),
  DEV_COMPANY_NAME: z.string().default("Apex Precision Engineering Pvt. Ltd."),
  DEV_COMPANY_SLUG: z.string().default("apex-precision"),
  DEV_COMPANY_EMAIL: z.string().email().default("procurement@apexprecision.in"),
  DEV_ADMIN_NAME: z.string().default("Rajesh Sharma"),
  DEV_ADMIN_EMAIL: z.string().email().default("rajesh@apexprecision.in"),
  DEV_ADMIN_PASSWORD: z.string().min(12).default("ApexAdmin@2026"),
});

export function parseEnv(input: Record<string, unknown>) {
  return schema.parse(input);
}

export const env = parseEnv(process.env);
