import type { ApplicationFilter } from "@/types/applications";

export const applicationListKey = ["vendor-applications"] as const;

export function applicationPageKey(
  adminId: string | undefined,
  status: ApplicationFilter,
  search: string,
  page: number,
) {
  return [...applicationListKey, adminId, status, search, page] as const;
}
