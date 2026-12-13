import { afterEach, describe, expect, spyOn, test } from "bun:test";
import { auth } from "../lib/auth";
import {
  requireAnyPermission,
  requireAuth,
  requireCompany,
  requirePermission,
  requireSuperAdmin,
} from "./auth";
import { resolveAuthority } from "../core/access/resolve-authority";
afterEach(() => {
  spyOn(auth.api, "getSession").mockRestore();
});
function response(locals: Record<string, unknown> = {}) {
  let status = 200;
  const res = {
    locals,
    status(code: number) {
      status = code;
      return this;
    },
    json(_value: unknown) {
      return this;
    },
  };
  return { res, status: () => status };
}
function snapshot(permissions: string[], platform = false) {
  return {
    authority: resolveAuthority({
      isSuperAdmin: platform,
      enabledModules: ["company", "masters"],
      roleGrants: permissions,
    }),
    member: {
      companyId: "company-a",
      role: "viewer",
      companies: { timezone: "Asia/Kolkata" },
    },
    contextError: null,
  };
}
describe("authority middleware", () => {
  test("missing session is unauthorized", async () => {
    spyOn(auth.api, "getSession").mockResolvedValue(null);
    const { res, status } = response();
    await requireAuth({ headers: {} } as never, res as never, () => {
      throw Error("unexpected next");
    });
    expect(status()).toBe(401);
  });
  test("role labels without loaded grants never authorize", () => {
    const { res, status } = response({ companyRole: "owner" });
    requirePermission("members:manage")({} as never, res as never, () => {
      throw Error("unexpected next");
    });
    expect(status()).toBe(403);
  });
  test("resolved permissions authorize", () => {
    const { res } = response({ authoritySnapshot: snapshot(["masters:read"]) });
    let allowed = false;
    requirePermission("masters:read")({} as never, res as never, () => {
      allowed = true;
    });
    expect(allowed).toBe(true);
  });
  test("client header cannot target another tenant", async () => {
    const { res, status } = response({
      user: { id: "u" },
      authoritySnapshot: snapshot([]),
    });
    await requireCompany(
      { headers: { "x-company-id": "company-b" }, query: {} } as never,
      res as never,
      () => {
        throw Error("unexpected next");
      },
    );
    expect(status()).toBe(403);
  });
  test("server context works without a header", async () => {
    const { res } = response({
      user: { id: "u" },
      authoritySnapshot: snapshot([]),
    });
    let allowed = false;
    await requireCompany(
      { headers: {}, query: {} } as never,
      res as never,
      () => {
        allowed = true;
      },
    );
    expect(allowed).toBe(true);
    expect(res.locals.companyId).toBe("company-a");
  });
  test("ambiguous membership requires primary assignment", async () => {
    const { res, status } = response({
      user: { id: "u" },
      authoritySnapshot: {
        ...snapshot([]),
        member: undefined,
        contextError: "Assign primary company",
      },
    });
    await requireCompany(
      { headers: {}, query: {} } as never,
      res as never,
      () => {
        throw Error("unexpected next");
      },
    );
    expect(status()).toBe(409);
  });
  test("company admin is not a platform admin", async () => {
    const { res, status } = response({
      user: { id: "u" },
      authoritySnapshot: snapshot(["company:read", "members:manage"]),
    });
    await requireSuperAdmin({} as never, res as never, () => {
      throw Error("unexpected next");
    });
    expect(status()).toBe(403);
  });
  test("requireAnyPermission allows narrow lookup without full read", () => {
    const { res } = response({
      authoritySnapshot: snapshot(["masters:lookup"]),
    });
    let allowed = false;
    requireAnyPermission(["masters:lookup", "masters:read"])(
      {} as never,
      res as never,
      () => {
        allowed = true;
      },
    );
    expect(allowed).toBe(true);
  });
  test("requireAnyPermission denies when none of the permissions are held", () => {
    const { res, status } = response({
      authoritySnapshot: snapshot(["company:read"]),
    });
    requireAnyPermission(["masters:lookup", "masters:read"])(
      {} as never,
      res as never,
      () => {
        throw Error("unexpected next");
      },
    );
    expect(status()).toBe(403);
  });
});
