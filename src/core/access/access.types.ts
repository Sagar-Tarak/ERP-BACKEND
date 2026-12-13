import type { CompanyRole } from "../../config/permissions";
export type AccessModule = "company" | "masters" | "procurement" | "finance";
export interface AuthorityInput {
  isSuperAdmin: boolean;
  role?: CompanyRole | null;
  roleGrants?: string[];
  directGrants?: string[];
  directDenials?: string[];
  enabledModules?: string[] | null;
  active?: boolean;
}
export interface EffectiveAuthority {
  isSuperAdmin: boolean;
  role: CompanyRole | null;
  enabledModules: AccessModule[];
  permissions: string[];
  can(permission: string): boolean;
  canModule(module: string): boolean;
}
