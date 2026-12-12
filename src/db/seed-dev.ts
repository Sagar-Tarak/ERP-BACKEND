/**
 * Idempotent development seed script.
 * Creates:
 *   1. Company Admin User
 *   2. Company + default Chart of Accounts
 *   3. Company membership linking user as "owner"
 *
 * Run: bun run src/db/seed-dev.ts
 */
import crypto from "node:crypto";
import { prisma } from "./prisma";
import { auth } from "../lib/auth";
import { env } from "../config/env";
import { seedDefaultAccountingSetup } from "../modules/companies/accounting-settings.service";

const COMPANY_DATA = {
  id: "cmp_apex_precision_01",
  name: env.DEV_COMPANY_NAME,
  slug: env.DEV_COMPANY_SLUG,
  email: env.DEV_COMPANY_EMAIL,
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
  name: env.DEV_ADMIN_NAME,
  email: env.DEV_ADMIN_EMAIL,
  password: env.DEV_ADMIN_PASSWORD,
};

async function main() {
  // 1. Ensure Admin User exists via better-auth
  let user = await prisma.users.findUnique({
    where: { email: ADMIN_USER.email },
  });

  if (!user) {
    if (!ADMIN_USER.password)
      throw new Error(
        "DEV_ADMIN_PASSWORD is required to create the development admin",
      );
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
    user = await prisma.users.findUnique({
      where: { id: signUpRes.user.id },
    });
    if (!user) {
      throw new Error("Admin user was not found after signUpEmail");
    }
    console.log(`Created admin user: ${ADMIN_USER.name} <${ADMIN_USER.email}>`);
  } else {
    console.log(
      `Admin user already exists: ${ADMIN_USER.name} <${ADMIN_USER.email}>`,
    );
  }

  // 2. Ensure Company exists
  let company = await prisma.companies.findUnique({
    where: { slug: COMPANY_DATA.slug },
  });

  if (!company) {
    company = await prisma.$transaction(async (tx) => {
      const created = await tx.companies.create({ data: COMPANY_DATA });
      await seedDefaultAccountingSetup(created.id, user.id, tx);
      return created;
    });
    console.log(`Created company: ${company.name} (${company.id})`);
  } else {
    console.log(`Company already exists: ${company.name} (${company.id})`);
  }

  // 3. Ensure user is linked to Company as owner
  const existingMembership = await prisma.companyUsers.findFirst({
    where: {
      companyId: company.id,
      userId: user.id,
    },
  });

  if (!existingMembership) {
    await prisma.companyUsers.create({
      data: {
        id: `cu_${crypto.randomUUID().slice(0, 12)}`,
        companyId: company.id,
        userId: user.id,
        role: "owner",
        isActive: true,
      },
    });
    console.log(`Linked ${ADMIN_USER.email} to ${company.name} as owner`);
  } else {
    console.log(`Membership already exists for ${ADMIN_USER.email}`);
  }

  console.log("\n--- Company Login Credentials ---");
  console.log(`Company : ${company.name} (${company.id})`);
  console.log(`Admin   : ${ADMIN_USER.name}`);
  console.log(`Email   : ${ADMIN_USER.email}`);
  console.log("Password: configured with DEV_ADMIN_PASSWORD");
  process.exit(0);
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
