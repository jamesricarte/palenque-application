import type { ApplicationStatus } from "@palenque/shared-types";
import type { ApplicationFilter } from "@/types/applications";

export const pageSize = 12;

export const applicationFilters: ReadonlyArray<{
  value: ApplicationFilter;
  label: string;
}> = [
  { value: "all", label: "All applications" },
  { value: "submitted", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
];

export const statusLabels: Record<ApplicationStatus, string> = {
  submitted: "Pending review",
  approved: "Approved",
  rejected: "Rejected",
};
