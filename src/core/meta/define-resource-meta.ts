import type { ResourceMeta } from "./meta.types";
import type { MetaDomain, MetaField } from "./meta.types";
export function defineResourceMeta(meta: ResourceMeta): ResourceMeta {
  return Object.freeze(meta);
}

export function defineMasterMeta(input: {
  key: string;
  label: string;
  domain: MetaDomain;
  fields: MetaField[];
  endpoint?: string;
  noDelete?: boolean;
}): ResourceMeta {
  return defineResourceMeta({
    ...input,
    endpoint: input.endpoint ?? `/masters/${input.key}`,
    permissions: {
      read: "masters:read",
      create: `masters:${input.domain}:write`,
      update: `masters:${input.domain}:write`,
      ...(input.noDelete ? {} : { delete: `masters:${input.domain}:delete` }),
    },
    pagination: { mode: "offset", defaultPageSize: 20, maxPageSize: 100 },
    columns: [
      {
        key: "code",
        header: "Code",
        type: "string",
        accessorFallback: ["abbreviation"],
      },
      {
        key: "name",
        header: "Name",
        type: "string",
        accessorFallback: [
          "title",
          "accountName",
          "financialYear",
          "description",
        ],
      },
      { key: "isActive", header: "Status", type: "boolean" },
    ],
    noDelete: input.noDelete ?? false,
  });
}
