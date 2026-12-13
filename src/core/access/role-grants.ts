import { AppError } from "../../shared/http/errors";

export function assertGrantWithinAuthority(
  existing: readonly string[],
  requested: readonly string[],
  can: (permission: string) => boolean,
) {
  if (
    requested.some(
      (permission) => !existing.includes(permission) && !can(permission),
    )
  )
    throw AppError.forbidden("Cannot grant permissions beyond your authority");
}
