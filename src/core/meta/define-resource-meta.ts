import type { ResourceMeta } from "./meta.types";
export function defineResourceMeta(meta: ResourceMeta): ResourceMeta {
  return Object.freeze(meta);
}
