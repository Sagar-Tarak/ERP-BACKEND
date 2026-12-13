import type { CompanyRole } from "../../config/permissions";
export type AccessModule =
  | "company"
  | "masters"
  | "procurement"
  | "finance"
  | "procurement.pr"
  | "procurement.rfq"
  | "procurement.po"
  | "procurement.material_in"
  | "procurement.qc"
  | "procurement.grn"
  | "procurement.inspection"
  | "finance.invoices"
  | "finance.payments";
export interface AuthorityInput {
  isSuperAdmin: boolean;
  role?: CompanyRole | null;
  roleGrants?: string[];
  directGrants?: string[];
  directDenials?: string[];
  enabledModules?: string[] | null;
  active?: boolean;
  granularEntitlements?: boolean;
}
export interface EffectiveAuthority {
  isSuperAdmin: boolean;
  role: CompanyRole | null;
  enabledModules: AccessModule[];
  permissions: string[];
  can(permission: string): boolean;
  canModule(module: string): boolean;
}
