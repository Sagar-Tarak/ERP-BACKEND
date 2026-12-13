import { describe, expect, test } from "bun:test";
import { RESOURCE_REGISTRY } from "./resource-registry";
import { NAVIGATION } from "../../config/navigation";
import { resolveAuthority } from "../access/resolve-authority";
import { canReadMetadata, filterResourcePermissions } from "./meta-policy";

describe("resource registry", () => {
  test("registers all masters and the tax rates endpoint", () => {
    expect(Object.keys(RESOURCE_REGISTRY)).toHaveLength(27);
    expect(RESOURCE_REGISTRY.taxes.endpoint).toBe("/masters/taxes/rates");
    expect(RESOURCE_REGISTRY.budgets.noDelete).toBe(true);
  });
  test("lookup fields use lookup endpoints", () => {
    for (const resource of Object.values(RESOURCE_REGISTRY))
      for (const field of resource.fields)
        if (field.lookupEndpoint)
          expect(field.lookupEndpoint.endsWith("/lookup")).toBe(true);
  });
  test("master tables show code as the first data column", () => {
    for (const resource of Object.values(RESOURCE_REGISTRY))
      if (resource.columns.some((column) => column.key === "code"))
        expect(resource.columns[0]?.key).toBe("code");
  });
  test("every master navigation entry resolves to a resource", () => {
    const masters = NAVIGATION.find((node) => node.key === "masters");
    expect(masters?.children).toHaveLength(27);
    for (const item of masters?.children ?? [])
      expect(
        RESOURCE_REGISTRY[item.key.replace(/^masters-/, "")],
      ).toBeDefined();
  });
  test("metadata capabilities follow resolved authority and module entitlements", () => {
    const readOnly = resolveAuthority({
      isSuperAdmin: false,
      enabledModules: ["masters"],
      roleGrants: ["masters:read"],
    });
    expect(canReadMetadata(readOnly)).toBe(true);
    expect(
      filterResourcePermissions(RESOURCE_REGISTRY.items, readOnly),
    ).toEqual({ read: "masters:read" });
    const writer = resolveAuthority({
      isSuperAdmin: false,
      enabledModules: ["masters"],
      roleGrants: ["masters:read", "masters:inventory:write"],
    });
    expect(filterResourcePermissions(RESOURCE_REGISTRY.items, writer)).toEqual({
      read: "masters:read",
      create: "masters:inventory:write",
      update: "masters:inventory:write",
    });
    const disabled = resolveAuthority({
      isSuperAdmin: false,
      enabledModules: [],
      roleGrants: ["masters:read", "masters:inventory:write"],
    });
    expect(canReadMetadata(disabled)).toBe(false);
    expect(
      filterResourcePermissions(RESOURCE_REGISTRY.items, disabled),
    ).toEqual({});
  });
});
