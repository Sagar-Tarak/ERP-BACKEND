import type { AccessModule } from "./access.types";
export const ACCESS_MODULES: { key: AccessModule; label: string }[] = [
  { key: "company", label: "Company" },
  { key: "masters", label: "Masters" },
  { key: "procurement", label: "Procurement" },
  { key: "finance", label: "Finance" },
  { key: "procurement.pr", label: "Purchase requests" },
  { key: "procurement.rfq", label: "RFQ and quotations" },
  { key: "procurement.po", label: "Purchase orders" },
  { key: "procurement.material_in", label: "Material in" },
  { key: "procurement.qc", label: "Quality control" },
  { key: "procurement.grn", label: "Goods receipts" },
  { key: "procurement.inspection", label: "Inspection" },
  { key: "finance.invoices", label: "Invoices" },
  { key: "finance.payments", label: "Payments" },
];
export const ACCESS_MODULE_KEYS = ACCESS_MODULES.map((m) => m.key);
const domains: {
  module: AccessModule;
  entity: string;
  actions: string[];
  read?: string;
}[] = [
  { module: "company", entity: "company", actions: ["read", "update"] },
  {
    module: "company",
    entity: "members",
    actions: ["manage"],
    read: "company:read",
  },
  { module: "company", entity: "code_config", actions: ["read", "update"] },
  { module: "finance", entity: "accounting", actions: ["read", "update"] },
  {
    module: "masters",
    entity: "masters",
    actions: ["read", "lookup"],
  },
  ...["inventory", "finance", "accounts", "warehouse"].map((entity) => ({
    module: "masters" as const,
    entity: `masters:${entity}`,
    actions: ["write", "delete"],
    read: "masters:read",
  })),
  ...["pr", "rfq", "po", "grn"].map((entity) => ({
    module: "procurement" as const,
    entity,
    actions:
      entity === "po" || entity === "pr"
        ? ["read", "create", "update", "approve"]
        : ["read", "create", "update"],
  })),
  ...["invoices", "payments"].map((entity) => ({
    module: "finance" as const,
    entity,
    actions: ["read", "create"],
  })),
  ...["material_in", "qc", "inspection"].map((entity) => ({
    module: "procurement" as const,
    entity,
    actions: ["read", "create", "update"],
  })),
];
export const PERMISSIONS = domains.flatMap((domain) =>
  domain.actions.map((action) => ({
    key: `${domain.entity}:${action}`,
    module: domain.module,
    entitlement: ([
      "pr",
      "rfq",
      "po",
      "material_in",
      "qc",
      "grn",
      "inspection",
    ].includes(domain.entity)
      ? `procurement.${domain.entity}`
      : ["invoices", "payments"].includes(domain.entity)
        ? `finance.${domain.entity}`
        : domain.module) as AccessModule,
    entity: domain.entity,
    action,
    label: `${domain.entity.replaceAll(":", " / ")} — ${action}`,
    dependencies: ["read", "lookup"].includes(action)
      ? []
      : [domain.read ?? `${domain.entity}:read`],
  })),
);
export const PERMISSION_BY_KEY = new Map(PERMISSIONS.map((p) => [p.key, p]));
export function moduleForPermission(permission: string): AccessModule | null {
  return PERMISSION_BY_KEY.get(permission)?.module ?? null;
}
