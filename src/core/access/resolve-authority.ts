import { ACCESS_MODULE_KEYS, PERMISSION_BY_KEY } from "./access-catalog";
import type { AuthorityInput, EffectiveAuthority } from "./access.types";
export function resolveAuthority(input: AuthorityInput): EffectiveAuthority {
  const enabledModules = ACCESS_MODULE_KEYS.filter((key) =>
    input.enabledModules?.includes(key),
  );
  const moduleEnabled = (key: string) => {
    if (enabledModules.includes(key as (typeof enabledModules)[number]))
      return true;
    if (!key.includes("."))
      return enabledModules.some((item) => item.startsWith(`${key}.`));
    const parent = key.split(".")[0];
    return (
      !input.granularEntitlements &&
      enabledModules.includes(parent as (typeof enabledModules)[number])
    );
  };
  const denies = new Set(input.directDenials ?? []);
  const granted = new Set([
    ...(input.roleGrants ?? []),
    ...(input.directGrants ?? []),
  ]);
  const allowed = new Set<string>();
  if (input.active !== false)
    for (const key of granted) {
      const definition = PERMISSION_BY_KEY.get(key);
      if (
        definition &&
        moduleEnabled(definition.entitlement) &&
        !denies.has(key)
      )
        allowed.add(key);
    }
  // Fixed point ensures a denied prerequisite also removes transitive dependants.
  let changed = true;
  while (changed) {
    changed = false;
    for (const key of allowed)
      if (
        PERMISSION_BY_KEY.get(key)!.dependencies.some(
          (dep) => !allowed.has(dep),
        )
      ) {
        allowed.delete(key);
        changed = true;
      }
  }
  return {
    isSuperAdmin: input.isSuperAdmin,
    role: input.role ?? null,
    enabledModules,
    permissions: [...allowed].sort(),
    can: (key) => allowed.has(key),
    canModule: (key) =>
      ACCESS_MODULE_KEYS.includes(key as (typeof enabledModules)[number]) &&
      moduleEnabled(key),
  };
}
