import { AppError } from "../http/errors";

export type LifecycleBlocker = {
  kind: "PERMISSION" | "LIFECYCLE" | "PHYSICAL" | "FINANCIAL";
  reason: string;
};
export type LifecycleCapability = {
  allowed: boolean;
  blockers: LifecycleBlocker[];
};

export function capabilityFrom(
  reasons: Array<string | false | null | undefined>,
): LifecycleCapability {
  const blockers = (reasons.filter(Boolean) as string[]).map((reason) => ({
    kind: "LIFECYCLE" as const,
    reason,
  }));
  return { allowed: blockers.length === 0, blockers };
}

type Transition<S extends string> = {
  readonly from: readonly S[];
  readonly to?: S;
  readonly blocked?: Partial<Record<S, string>>;
};

export function defineLifecycle<S extends string, A extends string>(def: {
  entity: string;
  field: string;
  actions: Record<A, Transition<S>>;
}) {
  const fromStates = (action: A): S[] => [...def.actions[action].from];
  const reason = (action: A, current: S | null | undefined): string | null => {
    if (current != null && def.actions[action].from.includes(current))
      return null;
    const blocked =
      current != null ? def.actions[action].blocked?.[current] : undefined;
    return (
      blocked ||
      `Cannot ${action.toLowerCase().replace(/_/g, " ")} this ${def.entity}: it is ${current ?? "in an unknown state"}`
    );
  };
  const assert = (action: A, current: S | null | undefined) => {
    const why = reason(action, current);
    if (why) throw AppError.conflict(why);
  };
  const capability = (
    action: A,
    current: S | null | undefined,
    extra: LifecycleBlocker[] = [],
  ): LifecycleCapability => {
    const why = reason(action, current);
    const blockers = why
      ? [{ kind: "LIFECYCLE" as const, reason: why }, ...extra]
      : extra;
    return { allowed: blockers.length === 0, blockers };
  };
  const conflict = (action: A): never => {
    throw AppError.conflict(
      `This ${def.entity} changed while you were working on it; it can no longer ${action.toLowerCase().replace(/_/g, " ")}. Reload and try again.`,
    );
  };
  const ACTION = Object.fromEntries(
    Object.keys(def.actions).map((action) => [action, action]),
  ) as { readonly [K in A]: K };
  return { ...def, ACTION, fromStates, reason, assert, capability, conflict };
}
