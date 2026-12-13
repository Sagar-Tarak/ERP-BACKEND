import type { EffectiveAuthority } from "../access/access.types";
import type { ResourceMeta } from "./meta.types";

export function canReadMetadata(authority: EffectiveAuthority): boolean {
  return authority.canModule("masters") && authority.can("masters:read");
}

export function filterResourcePermissions(
  meta: ResourceMeta,
  authority: EffectiveAuthority,
) {
  return Object.fromEntries(
    Object.entries(meta.permissions).filter(([, permission]) =>
      authority.can(permission),
    ),
  );
}
