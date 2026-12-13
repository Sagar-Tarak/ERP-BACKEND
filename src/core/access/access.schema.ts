import { z } from "zod";
import { ACCESS_MODULE_KEYS, PERMISSION_BY_KEY } from "./access-catalog";
import { companyRoleSchema } from "../../modules/companies/companies.schema";
import { workflowPolicySchema, workflowPolicyIssues } from "./workflow-policy";
export const permissionSchema = z
  .string()
  .refine((key) => PERMISSION_BY_KEY.has(key), "Unknown permission");
export const revisionSchema = z.number().int().nonnegative();
const rolesArraySchema = z
  .array(
    z.object({
      role: companyRoleSchema,
      permissions: z.array(permissionSchema).max(100),
    }),
  )
  .length(7)
  .superRefine((roles, context) => {
    if (new Set(roles.map((r) => r.role)).size !== 7)
      context.addIssue({
        code: "custom",
        message: "Each role must appear exactly once",
      });
    for (const role of roles)
      for (const key of role.permissions) {
        if (
          PERMISSION_BY_KEY.get(key)!.dependencies.some(
            (dep) => !role.permissions.includes(dep),
          )
        )
          context.addIssue({
            code: "custom",
            message: `${role.role}: ${key} requires its prerequisite permissions`,
          });
      }
  });

export const policySchema = z
  .object({
    revision: revisionSchema,
    enabledModules: z
      .array(z.enum(ACCESS_MODULE_KEYS))
      .max(ACCESS_MODULE_KEYS.length),
    roles: rolesArraySchema,
  })
  .strict();

export const modulesPolicySchema = z
  .object({
    revision: revisionSchema,
    enabledModules: z
      .array(z.enum(ACCESS_MODULE_KEYS))
      .max(ACCESS_MODULE_KEYS.length),
    workflowPolicy: workflowPolicySchema,
  })
  .strict()
  .superRefine((value, ctx) => {
    for (const message of workflowPolicyIssues(
      value.workflowPolicy,
      value.enabledModules,
    ))
      ctx.addIssue({ code: "custom", message, path: ["workflowPolicy"] });
  });

export const rolesPolicySchema = z
  .object({
    revision: revisionSchema,
    roles: rolesArraySchema,
  })
  .strict();
export const memberAccessSchema = z
  .object({
    revision: revisionSchema,
    role: companyRoleSchema,
    isActive: z.boolean(),
    directDenials: z.array(permissionSchema).max(100),
    isPrimary: z.boolean().optional(),
  })
  .strict();
export const previewAccessSchema = z
  .object({
    role: companyRoleSchema,
    enabledModules: z
      .array(z.enum(ACCESS_MODULE_KEYS))
      .max(ACCESS_MODULE_KEYS.length)
      .optional(),
    rolePermissions: z.array(permissionSchema).max(100).optional(),
    directDenials: z.array(permissionSchema).max(100).optional(),
    isActive: z.boolean().optional(),
  })
  .strict();
export type PolicyInput = z.infer<typeof policySchema>;
export type PreviewAccessInput = z.infer<typeof previewAccessSchema>;
