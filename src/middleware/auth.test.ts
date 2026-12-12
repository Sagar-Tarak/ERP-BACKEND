import { afterEach, describe, expect, spyOn, test } from "bun:test";
import { auth } from "../lib/auth";
import {
  createRequireCompany,
  requireAuth,
  requirePermission,
  ROLE_PERMISSIONS,
} from "./auth";

afterEach(() => {
  spyOn(auth.api, "getSession").mockRestore();
});

function response(locals: Record<string, unknown> = {}) {
  let status = 200;
  let body: unknown;
  const res = {
    locals,
    status(code: number) {
      status = code;
      return this;
    },
    json(value: unknown) {
      body = value;
      return this;
    },
  };
  return { res, result: () => ({ status, body }) };
}

function permissionResult(role: string | undefined, permission: string) {
  let status = 200;
  let body: unknown;
  let nextCalled = false;
  const res = {
    locals: { companyRole: role },
    status(code: number) {
      status = code;
      return this;
    },
    json(value: unknown) {
      body = value;
      return this;
    },
  };
  requirePermission(permission)({} as never, res as never, () => {
    nextCalled = true;
  });
  return { status, body, nextCalled };
}

describe("permissions", () => {
  test("owners and admins can manage members", () => {
    expect(ROLE_PERMISSIONS.owner).toContain("members:manage");
    expect(permissionResult("owner", "members:manage").nextCalled).toBe(true);
    expect(permissionResult("admin", "members:manage").nextCalled).toBe(true);
  });

  test("viewers cannot mutate masters", () => {
    const result = permissionResult("viewer", "masters:inventory:write");
    expect(result.nextCalled).toBe(false);
    expect(result.status).toBe(403);
    expect(result.body).toMatchObject({ success: false });
  });

  test("every database role resolves to permissions", () => {
    expect(Object.keys(ROLE_PERMISSIONS).sort()).toEqual(
      [
        "accounts",
        "admin",
        "owner",
        "purchase_manager",
        "purchase_officer",
        "store_keeper",
        "viewer",
      ].sort(),
    );
    expect(
      permissionResult("purchase_manager", "masters:inventory:write")
        .nextCalled,
    ).toBe(true);
    expect(
      permissionResult("store_keeper", "masters:warehouse:write").nextCalled,
    ).toBe(true);
  });
});

describe("auth and tenant middleware", () => {
  test("rejects a missing session", async () => {
    spyOn(auth.api, "getSession").mockResolvedValue(null);
    const { res, result } = response();
    let nextCalled = false;
    await requireAuth({ headers: {} } as never, res as never, () => {
      nextCalled = true;
    });
    expect(nextCalled).toBe(false);
    expect(result()).toMatchObject({ status: 401, body: { success: false } });
  });

  test("attaches a valid session and user", async () => {
    spyOn(auth.api, "getSession").mockResolvedValue({
      user: { id: "user-1", email: "user@example.com" },
      session: { id: "session-1" },
    } as never);
    const { res } = response();
    let nextCalled = false;
    await requireAuth({ headers: {} } as never, res as never, () => {
      nextCalled = true;
    });
    expect(nextCalled).toBe(true);
    expect(res.locals.user).toMatchObject({ id: "user-1" });
    expect(res.locals.session).toMatchObject({ id: "session-1" });
  });

  test("accepts an active member of the requested company", async () => {
    const requireCompany = createRequireCompany(async () => ({
      role: "viewer",
      isActive: true,
      companies: { isActive: true, timezone: "Asia/Kolkata" },
    }));
    const { res } = response({ user: { id: "user-1" } });
    let nextCalled = false;
    await requireCompany(
      { headers: { "x-company-id": "company-1" }, query: {} } as never,
      res as never,
      () => {
        nextCalled = true;
      },
    );
    expect(nextCalled).toBe(true);
    expect(res.locals.companyId).toBe("company-1");
    expect(res.locals.companyRole).toBe("viewer");
  });

  test("rejects membership in an inactive company", async () => {
    const requireCompany = createRequireCompany(async () => ({
      role: "owner",
      isActive: true,
      companies: { isActive: false, timezone: "Asia/Kolkata" },
    }));
    const { res, result } = response({ user: { id: "user-1" } });
    let nextCalled = false;
    await requireCompany(
      { headers: { "x-company-id": "company-1" }, query: {} } as never,
      res as never,
      () => {
        nextCalled = true;
      },
    );
    expect(nextCalled).toBe(false);
    expect(result()).toMatchObject({ status: 403, body: { success: false } });
  });
});
