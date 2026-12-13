import { describe, expect, test } from "bun:test";
import { z } from "zod";
import { createMasterRouter } from "./master-router";
import { resolveAuthority } from "../../core/access/resolve-authority";

type Handler = (req: unknown, res: unknown, next: () => void) => void;
type RouteLayer = {
  route?: {
    path: string;
    methods: Record<string, boolean>;
    stack: { handle: Handler }[];
  };
};
const noop = () => {};
const router = createMasterRouter({
  auditTable: "example",
  permissions: {
    write: "masters:inventory:write",
    delete: "masters:inventory:delete",
  },
  createSchema: z.object({ name: z.string().min(1) }),
  updateSchema: z.object({ name: z.string().min(1).optional() }),
  controller: {
    list: noop,
    lookup: noop,
    getById: noop,
    create: noop,
    update: noop,
    remove: noop,
  },
});
const layers = router.stack as unknown as RouteLayer[];
function route(path: string, method: string) {
  const layer = layers.find(
    (item) => item.route?.path === path && item.route.methods[method],
  );
  if (!layer?.route) throw new Error("Route missing");
  return layer.route.stack;
}
function response(grants: string[]) {
  let status = 200;
  const authority = resolveAuthority({
    isSuperAdmin: false,
    enabledModules: ["masters"],
    roleGrants: grants,
  });
  return {
    locals: { authoritySnapshot: { authority } },
    status(value: number) {
      status = value;
      return this;
    },
    json() {
      return this;
    },
    getStatus: () => status,
  };
}
describe("master router", () => {
  test("registers lookup before the ID route and supports standard operations", () => {
    const routes = layers.flatMap((layer) =>
      layer.route ? [layer.route.path] : [],
    );
    expect(routes.indexOf("/lookup")).toBeLessThan(routes.indexOf("/:id"));
    for (const [path, method] of [
      ["/", "get"],
      ["/:id", "get"],
      ["/", "post"],
      ["/:id", "put"],
      ["/:id", "delete"],
    ])
      expect(route(path, method)).toBeDefined();
  });
  test("read-only users cannot create or delete", () => {
    for (const [path, method] of [
      ["/", "post"],
      ["/:id", "delete"],
    ]) {
      const res = response(["masters:read"]);
      let passed = false;
      route(path, method)[0].handle({}, res, () => {
        passed = true;
      });
      expect(passed).toBe(false);
      expect(res.getStatus()).toBe(403);
    }
  });
  test("write permission and body validation are both required", () => {
    const res = response(["masters:read", "masters:inventory:write"]);
    let passed = false;
    route("/", "post")[0].handle({}, res, () => {
      passed = true;
    });
    expect(passed).toBe(true);
    passed = false;
    route("/", "post")[1].handle({ body: { name: "" } }, res, () => {
      passed = true;
    });
    expect(passed).toBe(false);
    expect(res.getStatus()).toBe(400);
  });
});
