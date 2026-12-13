import { describe, expect, test } from "bun:test";
import { resolveAuthority } from "./resolve-authority";
import { PERMISSIONS, ACCESS_MODULE_KEYS } from "./access-catalog";
import { policySchema, previewAccessSchema } from "./access.schema";
import { buildUserNavigation } from "../../config/navigation";
const all = PERMISSIONS.map((p) => p.key);
describe("authority policy", () => {
  test("missing entitlements and unknown grants fail closed", () => {
    expect(
      resolveAuthority({ isSuperAdmin: false, roleGrants: all }).permissions,
    ).toEqual([]);
    expect(
      resolveAuthority({
        isSuperAdmin: false,
        enabledModules: ["unknown"],
        directGrants: ["unknown:read", "*"],
      }).permissions,
    ).toEqual([]);
  });
  for (const module of ACCESS_MODULE_KEYS)
    test(`disabled ${module} blocks every owned permission including direct grants`, () => {
      const access = resolveAuthority({
        isSuperAdmin: false,
        enabledModules: ACCESS_MODULE_KEYS.filter(
          (m) => m !== module && !m.startsWith(`${module}.`),
        ),
        granularEntitlements: true,
        roleGrants: all,
        directGrants: all,
      });
      for (const p of PERMISSIONS.filter(
        (p) => p.entitlement === module || p.module === module,
      ))
        expect(access.can(p.key)).toBe(false);
    });
  test("legacy parent enables children, granular policy only enables selected children", () => {
    const legacy = resolveAuthority({
      isSuperAdmin: false,
      enabledModules: ["procurement"],
      roleGrants: all,
    });
    const granular = resolveAuthority({
      isSuperAdmin: false,
      enabledModules: ["procurement", "procurement.pr"],
      granularEntitlements: true,
      roleGrants: all,
    });
    expect(legacy.can("po:read")).toBe(true);
    expect(granular.can("pr:read")).toBe(true);
    expect(granular.can("po:read")).toBe(false);
    expect(granular.canModule("unknown.child")).toBe(false);
  });
  test("denied prerequisites remove dependent actions", () => {
    const access = resolveAuthority({
      isSuperAdmin: false,
      enabledModules: ACCESS_MODULE_KEYS,
      roleGrants: all,
      directDenials: ["masters:read", "po:read"],
    });
    expect(access.can("masters:inventory:write")).toBe(false);
    expect(access.can("masters:accounts:delete")).toBe(false);
    expect(access.can("po:approve")).toBe(false);
    expect(access.can("rfq:create")).toBe(true);
  });
  test("platform power does not grant tenant access", () => {
    const access = resolveAuthority({
      isSuperAdmin: true,
      enabledModules: [],
      directGrants: all,
    });
    expect(access.permissions).toEqual([]);
    expect(access.can("anything:here")).toBe(false);
    expect(
      buildUserNavigation(access.permissions, true).some(
        (n) => n.key === "companies",
      ),
    ).toBe(true);
    expect(
      buildUserNavigation(access.permissions, true).some(
        (n) => n.key === "masters",
      ),
    ).toBe(false);
  });
  test("inactive membership blocks grants", () => {
    expect(
      resolveAuthority({
        isSuperAdmin: false,
        active: false,
        enabledModules: ACCESS_MODULE_KEYS,
        roleGrants: all,
      }).permissions,
    ).toEqual([]);
  });
  test("navigation and API policy agree", () => {
    for (const enabledModules of [[], ["masters"]]) {
      const access = resolveAuthority({
        isSuperAdmin: false,
        enabledModules,
        roleGrants: all,
      });
      expect(
        buildUserNavigation(access.permissions).some(
          (n) => n.key === "masters",
        ),
      ).toBe(access.can("masters:read"));
    }
  });
  test("explicit denial overrides direct grants and canModule reflects entitlements", () => {
    const access = resolveAuthority({
      isSuperAdmin: false,
      enabledModules: ["masters"],
      roleGrants: ["masters:read"],
      directGrants: ["masters:inventory:write"],
      directDenials: ["masters:inventory:write"],
    });
    expect(access.can("masters:read")).toBe(true);
    expect(access.can("masters:inventory:write")).toBe(false);
    expect(access.canModule("masters")).toBe(true);
    expect(access.canModule("finance")).toBe(false);
    expect(access.canModule("unknown")).toBe(false);
  });
  test("schema rejects unknown permissions, unknown modules, and missing dependencies", () => {
    expect(
      previewAccessSchema.safeParse({
        role: "viewer",
        enabledModules: ["unknown"],
      }).success,
    ).toBe(false);
    expect(
      previewAccessSchema.safeParse({
        role: "viewer",
        directDenials: ["masters:create"],
      }).success,
    ).toBe(false);
    expect(
      policySchema.safeParse({
        revision: 0,
        enabledModules: ["masters"],
        roles: [
          { role: "owner", permissions: ["masters:inventory:write"] },
          { role: "admin", permissions: [] },
          { role: "purchase_manager", permissions: [] },
          { role: "purchase_officer", permissions: [] },
          { role: "store_keeper", permissions: [] },
          { role: "accounts", permissions: [] },
          { role: "viewer", permissions: [] },
        ],
      }).success,
    ).toBe(false);
  });
});
