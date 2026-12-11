/**
 * Idempotent development seed script.
 * Creates:
 *   1. Company Admin User
 *   2. Company + default Chart of Accounts
 *   3. Company membership linking user as "owner"
 *
 * Run: bun run src/db/seed-dev.ts
 */
import "dotenv/config";
import crypto from "node:crypto";
import { and, eq } from "drizzle-orm";
import { db } from "./index";
import { users } from "./schema/auth";
import { companies, companyUsers } from "./schema/tenants";
import { auth } from "../lib/auth";
import { seedDefaultAccountingSetup } from "../modules/companies/accounting-settings.service";

const COMPANY_DATA = {
  id: "cmp_apex_precision_01",
  name: process.env.DEV_COMPANY_NAME ?? "Apex Precision Engineering Pvt. Ltd.",
  slug: process.env.DEV_COMPANY_SLUG ?? "apex-precision",
  email: process.env.DEV_COMPANY_EMAIL ?? "procurement@apexprecision.in",
  phone: "+91 79 4002 8800",
  website: "https://apexprecision.in",
  addressLine1: "Plot 42, GIDC Industrial Estate",
  addressLine2: "Phase III, Vatva",
  city: "Ahmedabad",
  state: "Gujarat",
  country: "IN",
  postalCode: "382445",
  taxNumber: "24AAACA8492K1Z9",
  defaultCurrency: "INR",
  timezone: "Asia/Kolkata",
  fiscalYearStart: "04-01",
  dateFormat: "DD/MM/YYYY",
};

const ADMIN_USER = {
  name: process.env.DEV_ADMIN_NAME ?? "Rajesh Sharma",
  email: process.env.DEV_ADMIN_EMAIL ?? "rajesh@apexprecision.in",
  password: process.env.DEV_ADMIN_PASSWORD ?? "ApexAdmin@2026",
};

async function cleanupPreviousPlaceholder() {
  await db.delete(companies).where(eq(companies.id, "cmp_dev_acme_01"));
  await db.delete(users).where(eq(users.email, "company.admin@acme.dev"));
}

async function main() {
  await cleanupPreviousPlaceholder();

  // 1. Ensure Admin User exists via better-auth
  let [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, ADMIN_USER.email))
    .limit(1);

  if (!user) {
    const signUpRes = await auth.api.signUpEmail({
      body: {
        name: ADMIN_USER.name,
        email: ADMIN_USER.email,
        password: ADMIN_USER.password,
      },
    });
    if (!signUpRes?.user?.id) {
      throw new Error("Failed to create company admin user via better-auth");
    }
    [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, signUpRes.user.id))
      .limit(1);
    console.log(`Created admin user: ${ADMIN_USER.name} <${ADMIN_USER.email}>`);
  } else {
    console.log(`Admin user already exists: ${ADMIN_USER.name} <${ADMIN_USER.email}>`);
  }

  // 2. Ensure Company exists
  let [company] = await db
    .select()
    .from(companies)
    .where(eq(companies.slug, COMPANY_DATA.slug))
    .limit(1);

  if (!company) {
    company = await db.transaction(async (tx) => {
      const [created] = await tx.insert(companies).values(COMPANY_DATA).returning();
      await seedDefaultAccountingSetup(created.id, user.id, tx);
      return created;
    });
    console.log(`Created company: ${company.name} (${company.id})`);
  } else {
    console.log(`Company already exists: ${company.name} (${company.id})`);
  }

  // 3. Ensure user is linked to Company as owner
  const [existingMembership] = await db
    .select()
    .from(companyUsers)
    .where(
      and(
        eq(companyUsers.companyId, company.id),
        eq(companyUsers.userId, user.id),
      ),
    )
    .limit(1);

  if (!existingMembership) {
    await db.insert(companyUsers).values({
      id: `cu_${crypto.randomUUID().slice(0, 12)}`,
      companyId: company.id,
      userId: user.id,
      role: "owner",
      isActive: true,
    });
    console.log(`Linked ${ADMIN_USER.email} to ${company.name} as owner`);
  } else {
    console.log(`Membership already exists for ${ADMIN_USER.email}`);
  }

  console.log("\n--- Company Login Credentials ---");
  console.log(`Company : ${company.name} (${company.id})`);
  console.log(`Admin   : ${ADMIN_USER.name}`);
  console.log(`Email   : ${ADMIN_USER.email}`);
  console.log(`Password: ${ADMIN_USER.password}`);
  process.exit(0);
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
