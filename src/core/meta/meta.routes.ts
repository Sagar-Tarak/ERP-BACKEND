import { Router } from "express";
import {
  requireAuth,
  requireCompany,
  requirePermission,
  requestAuthority,
} from "../../middleware/auth";
import { ok, fail } from "../../shared/http/response";
import { RESOURCE_REGISTRY } from "./resource-registry";
import { canReadMetadata, filterResourcePermissions } from "./meta-policy";

const router = Router();
router.use(requireAuth, requireCompany);
router.get("/resources", async (_req, res) => {
  const snapshot = await requestAuthority(res);
  const data = Object.values(RESOURCE_REGISTRY)
    .filter(
      (meta) =>
        canReadMetadata(snapshot.authority) &&
        snapshot.authority.can(meta.permissions.read),
    )
    .map((meta) => ({
      key: meta.key,
      label: meta.label,
      endpoint: meta.endpoint,
      domain: meta.domain,
    }));
  ok(res, {
    resources: data,
    authorityRevision: snapshot.member?.companies.authorityRevision ?? 0,
    schemaVersion: 1,
  });
});
router.get(
  "/resources/:resource",
  requirePermission("masters:read"),
  (req, res) => {
    const resource = Array.isArray(req.params.resource)
      ? req.params.resource[0]
      : req.params.resource;
    const meta = RESOURCE_REGISTRY[resource];
    if (!meta) return fail(res, 404, "Resource not found");
    const snapshot = res.locals.authoritySnapshot;
    if (!snapshot || !canReadMetadata(snapshot.authority))
      return fail(res, 403, "Forbidden");
    const authority = snapshot.authority;
    const permissions = filterResourcePermissions(meta, authority);
    ok(res, {
      ...meta,
      permissions,
      authorityRevision: snapshot.member?.companies.authorityRevision ?? 0,
      schemaVersion: 1,
    });
  },
);
export default router;
