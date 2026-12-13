import type { auth } from "../lib/auth";
import type { CompanyRole } from "../middleware/auth";

declare global {
  namespace Express {
    interface Locals {
      authoritySnapshot?: import("../core/access/load-authority").AuthoritySnapshot;
      user: typeof auth.$Infer.Session.user;
      session: typeof auth.$Infer.Session.session;
      companyId: string;
      companyRole: CompanyRole;
      validatedBody: Record<string, unknown>;
      validatedQuery: Record<string, unknown>;
      validatedParams: Record<string, string>;
    }
  }
}
