import { ChevronRight, Store } from "lucide-react";
import { Link } from "react-router-dom";
import { ApplicantAvatar } from "@/features/applications/components/ApplicantAvatar";
import { ApplicationStatus } from "@/features/applications/components/ApplicationStatus";
import type { ApplicationSummary } from "@/types/applications";
import { formatDate } from "@/utils/formatDate";

type ApplicationsTableProps = {
  applications: ApplicationSummary[];
  queryString: string;
};

export function ApplicationsTable({
  applications,
  queryString,
}: ApplicationsTableProps) {
  return (
    <table className="block w-full text-left md:table">
      <thead className="sr-only md:not-sr-only md:table-header-group">
        <tr className="border-y border-border bg-canvas text-xs text-muted">
          <th scope="col" className="px-5 py-3.5 font-medium sm:px-6">
            Applicant
          </th>
          <th scope="col" className="px-4 py-3.5 font-medium">
            Market
          </th>
          <th scope="col" className="px-4 py-3.5 font-medium">
            Submitted
          </th>
          <th scope="col" className="px-4 py-3.5 font-medium">
            Status
          </th>
          <th
            scope="col"
            className="px-5 py-3.5 text-right font-medium sm:px-6"
          >
            Action
          </th>
        </tr>
      </thead>
      <tbody className="block divide-y divide-border border-t border-border md:table-row-group md:border-t-0">
        {applications.map((application) => {
          const name = application.applicant_name || "Unnamed applicant";
          const url = `/applications/${application.id}${queryString ? `?${queryString}` : ""}`;

          return (
            <tr
              key={application.id}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-2 px-4 py-4 hover:bg-canvas sm:px-6 md:table-row md:p-0"
            >
              <td className="col-start-1 row-start-1 py-0 md:px-5 md:py-4.5 lg:px-6">
                <div className="flex min-w-0 items-center gap-3">
                  <ApplicantAvatar name={application.applicant_name} />
                  <div className="min-w-0">
                    <Link
                      className="block font-semibold break-words hover:text-brand-strong hover:underline"
                      to={url}
                    >
                      {name}
                    </Link>
                    <div className="mt-0.5 text-xs text-muted">
                      Application #{application.id}
                    </div>
                  </div>
                </div>
              </td>
              <td className="col-start-1 row-start-2 pl-12 md:px-4 md:py-4">
                <span className="flex items-center gap-1.5 text-xs text-muted md:text-sm md:text-ink">
                  <Store
                    aria-hidden="true"
                    className="size-3.5 shrink-0 text-muted"
                  />
                  {application.market_name || "Market unavailable"}
                </span>
              </td>
              <td className="col-start-1 row-start-3 pl-12 text-xs text-muted md:px-4 md:py-4 md:text-sm">
                <time dateTime={application.created_at}>
                  {formatDate(application.created_at)}
                </time>
              </td>
              <td className="col-start-2 row-start-1 justify-self-end md:px-4 md:py-4">
                <ApplicationStatus status={application.status} />
              </td>
              <td className="col-start-2 row-span-2 row-start-2 justify-self-end text-right md:px-5 md:py-4 lg:px-6">
                <Link
                  to={url}
                  aria-label={`${application.status === "submitted" ? "Review" : "View"} application #${application.id}`}
                  className="inline-flex min-h-10 items-center justify-end gap-1 rounded-lg px-1.5 font-medium whitespace-nowrap text-brand-strong hover:bg-brand-tint md:px-2.5"
                >
                  {application.status === "submitted" ? "Review" : "View"}
                  <ChevronRight aria-hidden="true" className="size-4" />
                </Link>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
