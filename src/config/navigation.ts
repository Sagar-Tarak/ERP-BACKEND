export type NavigationNode = {
  key: string;
  label: string;
  route?: string;
  icon?: string;
  section?: string;
  permission?: string;
  children?: NavigationNode[];
};

const masterNames = {
  uom: "Units of measure",
  taxes: "Tax rates",
  warehouses: "Warehouses",
  "payment-terms": "Payment terms",
  departments: "Departments",
  "cost-centers": "Cost centers",
  budgets: "Budgets",
  categories: "Item categories",
  items: "Items",
  suppliers: "Suppliers",
  "account-groups": "Account groups",
  ledgers: "Ledger accounts",
  "bank-accounts": "Bank accounts",
  states: "States",
  branches: "Branches",
  "hsn-codes": "HSN codes",
  "sac-codes": "SAC codes",
  "terms-and-conditions": "Terms & conditions",
  reasons: "Reasons",
  brands: "Brands",
  "tax-sections": "Tax sections",
  "tds-payee-categories": "TDS payee categories",
  "tds-natures": "TDS natures",
  currencies: "Currencies",
  "storage-locations": "Storage locations",
  "exchange-rates": "Exchange rates",
  "tds-payee-rates": "TDS payee rates",
};
export const NAVIGATION: NavigationNode[] = [
  {
    key: "purchase-requests",
    label: "Purchase Requests",
    route: "/purchase-requests",
    icon: "ClipboardList",
    section: "Procurement",
    permission: "pr:read",
  },
  {
    key: "masters",
    label: "Masters",
    icon: "Database",
    section: "Business",
    permission: "masters:read",
    children: Object.entries(masterNames).map(([key, label]) => ({
      key: `masters-${key}`,
      label,
      route: `/masters/${key}`,
      permission: "masters:read",
    })),
  },
  {
    key: "dashboard",
    label: "Dashboard",
    route: "/",
    icon: "LayoutDashboard",
    section: "Overview",
  },
  {
    key: "companies",
    label: "Companies",
    route: "/companies",
    icon: "Building2",
    section: "Platform",
    permission: "__super_admin__",
  },
  {
    key: "plans",
    label: "Plans & Billing",
    route: "/plans",
    icon: "CreditCard",
    section: "Platform",
    permission: "__super_admin__",
  },
  {
    key: "feature-flags",
    label: "Feature Flags",
    route: "/feature-flags",
    icon: "ToggleRight",
    section: "Platform",
    permission: "__super_admin__",
  },
  {
    key: "audit-logs",
    label: "Audit Logs",
    route: "/audit-logs",
    icon: "ScrollText",
    section: "Platform",
    permission: "__super_admin__",
  },
  {
    key: "settings",
    label: "Company Settings",
    route: "/settings",
    icon: "Settings",
    section: "Administration",
    permission: "company:read",
  },
];

function hasPermission(
  permission: string | undefined,
  permissions: Set<string>,
) {
  return !permission || permissions.has(permission);
}

export function buildUserNavigation(
  permissions: string[],
  isSuperAdmin = false,
) {
  const allowed = new Set(permissions);

  const filter = (items: NavigationNode[]): NavigationNode[] =>
    items.reduce<NavigationNode[]>((result, item) => {
      const children = item.children ? filter(item.children) : undefined;
      if (item.permission === "__super_admin__" && !isSuperAdmin) return result;
      if (
        item.permission !== "__super_admin__" &&
        !hasPermission(item.permission, allowed)
      )
        return result;
      if (item.children && !children?.length) return result;
      result.push({ ...item, ...(children ? { children } : {}) });
      return result;
    }, []);

  return filter(NAVIGATION);
}
