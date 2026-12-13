/** Run explicitly: bun src/core/access/access.integration.ts. Uses isolated fixtures and removes only those fixtures. */
import { strict as assert } from "node:assert";
import { policySchema } from "./access.schema";
import app from "../../app";
import { prisma } from "../../db/prisma";
import { auth } from "../../lib/auth";
import { env } from "../../config/env";
import { runInTransaction } from "../../db/after-commit";
import { initializePolicy } from "./initialize-policy";
import { getCompanyAccess, updateCompanyPolicy } from "./access.service";
import { seedDefaultAccountingSetup } from "../../modules/companies/accounting-settings.service";

if (env.NODE_ENV !== "development")
  throw new Error("Integration fixtures require development mode");
const suffix = crypto.randomUUID();
const companyId = `access-test-${suffix}`;
const otherCompanyId = `access-other-${suffix}`;
const userIds: string[] = [];
const server = app.listen(0, "127.0.0.1");
await new Promise<void>((resolve) => server.on("listening", resolve));
const address = server.address();
if (!address || typeof address === "string")
  throw new Error("Missing listener");
const base = `http://127.0.0.1:${address.port}/api`;
async function login(email: string, password: string) {
  const response = await fetch(`${base}/auth/sign-in/email`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: env.FRONTEND_URL },
    body: JSON.stringify({ email, password }),
  });
  assert.equal(response.status, 200, `Login ${email}`);
  return response.headers
    .getSetCookie()
    .map((value) => value.split(";")[0])
    .join("; ");
}
async function request(
  path: string,
  cookie: string,
  method = "GET",
  body?: unknown,
  headers = {},
) {
  return fetch(`${base}${path}`, {
    method,
    headers: { cookie, "content-type": "application/json", ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}
let passed = 0;
function checked(label: string) {
  passed++;
  console.log(`PASS ${label}`);
}
try {
  for (const [email, password] of [
    [env.DEV_OWNER_EMAIL, env.DEV_OWNER_PASSWORD],
    [env.DEV_ADMIN_EMAIL, env.DEV_ADMIN_PASSWORD],
    ["platform@purchase.local", "PurchasePlatform123"],
    ["member@purchase.local", "PurchaseMember123"],
  ]) {
    await login(email!, password!);
    checked(`login ${email}`);
  }
  const actors: {
    role: "owner" | "admin" | "viewer";
    userId: string;
    cookie: string;
  }[] = [];
  for (const role of ["owner", "admin", "viewer"] as const) {
    const email = `access-${role}-${suffix}@purchase.local`;
    const result = await auth.api.signUpEmail({
      body: {
        name: `Access test ${role}`,
        email,
        password: "FixturePassword123",
      },
    });
    userIds.push(result.user.id);
    actors.push({
      role,
      userId: result.user.id,
      cookie: await login(email, "FixturePassword123"),
    });
  }
  const owner = actors[0]!;
  const admin = actors[1]!;
  const viewer = actors[2]!;
  const platform = await login(
    "platform@purchase.local",
    "PurchasePlatform123",
  );
  const platformUser = await prisma.users.findUniqueOrThrow({
    where: { email: "platform@purchase.local" },
  });
  await runInTransaction(async (tx) => {
    for (const id of [companyId, otherCompanyId]) {
      await tx.companies.create({
        data: {
          id,
          name: "Access integration fixture",
          slug: id,
          enabledModules: ["company", "masters", "finance", "procurement"],
        },
      });
      await initializePolicy(tx, id);
    }
    for (const actor of actors)
      await tx.companyUsers.create({
        data: {
          id: `${actor.role}-${suffix}`,
          companyId,
          userId: actor.userId,
          role: actor.role,
        },
      });
  });
  assert.equal((await request("/masters/uom", owner.cookie)).status, 200);
  assert.equal((await request("/companies/stats", admin.cookie)).status, 403);
  assert.equal((await request("/masters/uom", platform)).status, 403);
  assert.equal(
    (
      await request("/masters/uom", owner.cookie, "GET", undefined, {
        "x-company-id": otherCompanyId,
      })
    ).status,
    403,
  );
  checked("tenant isolation and platform/company privilege separation");
  const create = await request("/masters/uom", owner.cookie, "POST", {
    name: "Fixture units",
    abbreviation: "FIX",
    type: "quantity",
  });
  assert.equal(create.status, 201);
  assert.equal(
    (
      await request("/masters/uom", viewer.cookie, "POST", {
        name: "Denied",
        abbreviation: "DEN",
      })
    ).status,
    403,
  );
  checked("real master create and restricted member rejection");
  let policy = await getCompanyAccess(companyId);
  const original = {
    enabledModules: policy.enabledModules,
    roles: policy.roles,
  };
  let response = await request(
    `/companies/${companyId}/access`,
    platform,
    "PUT",
    {
      revision: policy.revision,
      enabledModules: ["company"],
      roles: policy.roles,
    },
  );
  assert.equal(response.status, 200);
  assert.equal((await request("/masters/uom", owner.cookie)).status, 403);
  const bootstrap = await (await request("/me", owner.cookie)).json();
  assert(
    !bootstrap.navigation.some((n: { key: string }) => n.key === "masters"),
  );
  const navigation = await (
    await request("/navigation/me", owner.cookie)
  ).json();
  assert.deepEqual(navigation.data.navigation, bootstrap.navigation);
  assert.equal(
    (
      await request(`/companies/${companyId}/access`, platform, "PUT", {
        revision: policy.revision,
        ...original,
      })
    ).status,
    409,
  );
  checked(
    "module revocation blocks direct API and navigation; stale save rejected",
  );
  policy = await getCompanyAccess(companyId);
  await updateCompanyPolicy(
    companyId,
    platformUser.id,
    policySchema.parse({ revision: policy.revision, ...original }),
  );
  policy = await getCompanyAccess(companyId);
  response = await request(
    `/companies/${companyId}/access/members/owner-${suffix}`,
    platform,
    "PUT",
    {
      revision: policy.revision,
      role: "viewer",
      isActive: true,
      directDenials: [],
    },
  );
  assert.equal(response.status, 400);
  assert.equal((await getCompanyAccess(companyId)).revision, policy.revision);
  checked("last owner protected and failed transaction rolls back revision");
  response = await request(
    `/companies/${otherCompanyId}/access/members/admin-${suffix}`,
    platform,
    "PUT",
    { revision: 0, role: "admin", isActive: true, directDenials: [] },
  );
  assert.equal(response.status, 404);
  response = await request(
    `/companies/${companyId}/access/members/admin-${suffix}`,
    platform,
    "PUT",
    {
      revision: policy.revision,
      role: "admin",
      isActive: true,
      directDenials: ["masters:read"],
    },
  );
  assert.equal(response.status, 200);
  assert.equal((await request("/masters/uom", admin.cookie)).status, 403);
  policy = await getCompanyAccess(companyId);
  assert(
    !policy.members
      .find((m) => m.role === "admin")!
      .permissions.includes("masters:inventory:write"),
  );
  assert(policy.audit.length >= 3);
  response = await request(
    `/companies/members/viewer-${suffix}`,
    viewer.cookie,
    "PUT",
    { revision: policy.revision, role: "owner" },
  );
  assert.equal(response.status, 403);
  checked(
    "member denial propagation, cross-company assignment, delegation, durable audit",
  );
  const edits = await Promise.all(
    [0, 1].map(() =>
      request(`/companies/${companyId}/access`, platform, "PUT", {
        revision: policy.revision,
        ...original,
      }),
    ),
  );
  assert.deepEqual(edits.map((r) => r.status).sort(), [200, 409]);
  checked("concurrent policy edits cannot lose updates");
  await prisma.companyUsers.create({
    data: {
      id: `secondary-${suffix}`,
      companyId: otherCompanyId,
      userId: viewer.userId,
      role: "viewer",
    },
  });
  assert.equal((await request("/masters/uom", viewer.cookie)).status, 409);
  policy = await getCompanyAccess(companyId);
  response = await request(
    `/companies/${companyId}/access/members/viewer-${suffix}`,
    platform,
    "PUT",
    {
      revision: policy.revision,
      role: "viewer",
      isActive: true,
      directDenials: [],
      isPrimary: true,
    },
  );
  assert.equal(response.status, 200);
  assert.equal((await request("/masters/uom", viewer.cookie)).status, 200);
  checked(
    "ambiguous memberships blocked until platform assigns primary company",
  );
  const memberRead = await request(
    `/companies/${companyId}/access/members/viewer-${suffix}`,
    platform,
  );
  assert.equal(memberRead.status, 200);
  const preview = await request(
    `/companies/${companyId}/access/preview`,
    platform,
    "POST",
    {
      role: "viewer",
      enabledModules: ["masters"],
      directDenials: ["masters:read"],
    },
  );
  assert.equal(preview.status, 200);
  const previewBody = await preview.json();
  assert(previewBody.data.permissions.includes("masters:lookup"));
  assert(!previewBody.data.permissions.includes("masters:read"));
  policy = await getCompanyAccess(companyId);
  response = await request(
    `/companies/${companyId}/access/members/viewer-${suffix}`,
    platform,
    "PUT",
    {
      revision: policy.revision,
      role: "viewer",
      isActive: true,
      directDenials: ["masters:read"],
      isPrimary: true,
    },
  );
  assert.equal(response.status, 200);
  assert.equal((await request("/masters/uom", viewer.cookie)).status, 403);
  assert.equal(
    (await request("/masters/uom/lookup", viewer.cookie)).status,
    200,
  );
  checked(
    "member read, access preview, and narrow lookup scoping without full-page read",
  );
  const dept = await prisma.departments.create({
    data: {
      id: `dept-a-${suffix}`,
      companyId,
      code: "DEPT-A",
      name: "Engineering",
    },
  });
  await assert.rejects(
    () =>
      prisma.departments.create({
        data: {
          id: `dept-dup-${suffix}`,
          companyId,
          code: "DEPT-B",
          name: "engineering",
        },
      }),
    /departments_company_name_uniq|Unique constraint/,
  );
  await assert.rejects(
    () =>
      prisma.costCenters.create({
        data: {
          id: `cc-cross-${suffix}`,
          companyId: otherCompanyId,
          code: "CC-X",
          name: "Cross Tenant",
          departmentId: dept.id,
        },
      }),
    /cost_centers_company_department_fkey|Foreign key constraint/,
  );
  await assert.rejects(
    () =>
      prisma.paymentTerms.create({
        data: {
          id: `pt-neg-${suffix}`,
          companyId,
          code: "NEG",
          name: "Invalid",
          days: -5,
        },
      }),
    /payment_terms_days_nonneg_chk|CHECK constraint/,
  );
  checked(
    "database enforces cross-tenant FKs, department name uniqueness, and CHECK constraints",
  );
  await runInTransaction(
    async (tx) => {
      await tx.accountGroups.create({
        data: {
          id: `partial-${suffix}`,
          companyId,
          code: "AG-001",
          name: "Existing Assets",
          nature: "asset",
          isSystem: true,
          createdBy: owner.userId,
        },
      });
      await seedDefaultAccountingSetup(companyId, owner.userId, tx);
    },
    { isolationLevel: "Serializable" },
  );
  const count = await prisma.ledgerAccounts.count({ where: { companyId } });
  await runInTransaction(
    (tx) => seedDefaultAccountingSetup(companyId, owner.userId, tx),
    { isolationLevel: "Serializable" },
  );
  assert.equal(
    await prisma.ledgerAccounts.count({ where: { companyId } }),
    count,
  );
  assert.equal(await prisma.accountGroups.count({ where: { companyId } }), 9);
  assert.equal(
    (
      await prisma.accountGroups.findUniqueOrThrow({
        where: { id: `partial-${suffix}` },
      })
    ).name,
    "Existing Assets",
  );
  checked(
    "partial accounting initialization and repeat seed preserve records without duplicates",
  );
  console.log(`${passed} integration checks passed`);
} finally {
  server.close();
  await prisma.auditLogs.deleteMany({
    where: { companyId: { in: [companyId, otherCompanyId] } },
  });
  await prisma.companies.deleteMany({
    where: { id: { in: [companyId, otherCompanyId] } },
  });
  await prisma.users.deleteMany({ where: { id: { in: userIds } } });
  await prisma.$disconnect();
}
