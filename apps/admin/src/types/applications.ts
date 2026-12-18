import type { ApplicationStatus } from "@palenque/shared-types";

export type { ApplicationStatus } from "@palenque/shared-types";

export type ApplicationFilter = ApplicationStatus | "all";

export type ApplicationSummary = {
  id: number;
  applicant_name: string | null;
  market_name: string | null;
  status: ApplicationStatus;
  created_at: string;
};

export type ApplicationDetail = ApplicationSummary & {
  phone: string | null;
  email: string | null;
  birth_date: string | null;
  description: string | null;
  reviewed_at: string | null;
  rejected_reason: string | null;
};

export type ApplicationQuery = {
  status: ApplicationFilter;
  search: string;
  page: number;
  suggestions?: boolean;
};

export type ApplicationList = {
  applications: ApplicationSummary[];
  total: number;
  counts: Record<ApplicationFilter, number>;
  suggested_query: string | null;
  suggestions: string[];
};
