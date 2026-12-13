/** Idempotent development seed: one company, owner, admin, and accounting setup. */
import { runInTransaction } from "./after-commit";
import { initializePolicy } from "../core/access/initialize-policy";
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

const USERS = [
  {
    name: "Restricted Member",
    email: "member@purchase.local",
    password: "PurchaseMember123",
    role: "viewer" as const,
  },
  ...(env.DEV_PLATFORM_EMAIL && env.DEV_PLATFORM_PASSWORD
    ? [
        {
          name: "Platform Administrator",
          email: env.DEV_PLATFORM_EMAIL,
          password: env.DEV_PLATFORM_PASSWORD,
          role: null,
        },
      ]
    : []),
  {
    name: env.DEV_OWNER_NAME,
    email: env.DEV_OWNER_EMAIL,
    password: env.DEV_OWNER_PASSWORD,
    role: "owner" as const,
  },
  {
    name: env.DEV_ADMIN_NAME,
    email: env.DEV_ADMIN_EMAIL,
    password: env.DEV_ADMIN_PASSWORD,
    role: "admin" as const,
  },
];

async function ensureUser(input: (typeof USERS)[number]) {
  const existing = await prisma.users.findUnique({
    where: { email: input.email },
  });
  if (existing) {
    console.log(`Reused ${input.email}; password unchanged.`);
    return existing;
  }

  const result = await auth.api.signUpEmail({
    body: { name: input.name, email: input.email, password: input.password },
  });
  if (!result?.user?.id) throw new Error(`Failed to create ${input.email}`);
  const user = await prisma.users.findUnique({ where: { id: result.user.id } });
  if (!user) throw new Error(`User not found after creation: ${input.email}`);
  console.log(`Created ${input.email}`);
  return user;
}

async function ensureMembership(
  companyId: string,
  userId: string,
  role: "owner" | "admin" | "viewer",
) {
  await prisma.companyUsers.upsert({
    where: { companyId_userId: { companyId, userId } },
    create: {
      id: `cu_${crypto.randomUUID().slice(0, 12)}`,
      companyId,
      userId,
      role,
      isActive: true,
    },
    update: {},
  });
}

async function main() {
  if (env.NODE_ENV !== "development")
    throw new Error("Demo seed requires NODE_ENV=development");
  const users = [];
  for (const input of USERS)
    users.push({ input, user: await ensureUser(input) });
  const owner = users.find((row) => row.input.role === "owner")!.user;
  const company = await prisma.companies.upsert({
    where: { slug: COMPANY_DATA.slug },
    create: {
      ...COMPANY_DATA,
      enabledModules: ["company", "masters", "finance"],
    },
    update: {},
  });
  await runInTransaction(
    async (tx) => {
      await initializePolicy(tx, company.id);
      await seedDefaultAccountingSetup(company.id, owner.id, tx);
    },
    { isolationLevel: "Serializable" },
  );
  for (const { input, user } of users) {
    if (input.role) await ensureMembership(company.id, user.id, input.role);
    else
      await prisma.platformAdmins.upsert({
        where: { userId: user.id },
        create: {
          id: crypto.randomUUID(),
          userId: user.id,
          isSuperAdmin: true,
        },
        update: {},
      });
  }
  console.log(
    `Company: ${company.name} (${company.id}). Existing assignments and passwords preserved.`,
  );
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
