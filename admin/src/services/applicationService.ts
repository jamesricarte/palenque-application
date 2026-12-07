import { sendAdminRequest } from "@/services/adminApi";
import type {
  ApplicationDetail,
  ApplicationList,
  ApplicationQuery,
} from "@/types/applications";

export function listApplications(
  token: string,
  query: ApplicationQuery,
  signal: AbortSignal,
) {
  return sendAdminRequest<ApplicationList>(
    token,
    { action: "list", ...query },
    signal,
  );
}

export function getApplication(token: string, id: number, signal: AbortSignal) {
  return sendAdminRequest<ApplicationDetail>(
    token,
    { action: "detail", id },
    signal,
  );
}

export function approveApplication(
  token: string,
  id: number,
  signal: AbortSignal,
) {
  return sendAdminRequest<ApplicationDetail>(
    token,
    { action: "approve", id },
    signal,
  );
}
