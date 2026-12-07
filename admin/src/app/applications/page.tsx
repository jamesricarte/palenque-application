import { ClipboardList, RefreshCw, SearchX } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";
import { Notice } from "@/components/ui/Notice";
import { applicationFilters } from "@/constants/applications";
import { ApplicationPagination } from "@/features/applications/components/ApplicationPagination";
import { ApplicationSearch } from "@/features/applications/components/ApplicationSearch";
import { ApplicationsSkeleton } from "@/features/applications/components/ApplicationsSkeleton";
import { ApplicationsTable } from "@/features/applications/components/ApplicationsTable";
import { useApplications } from "@/features/applications/hooks/useApplications";

export function ApplicationsPage() {
  const applications = useApplications();

  return (
    <main
      id="main-content"
      className="mx-auto w-full max-w-7xl px-4 py-7 sm:px-8 sm:py-10 lg:py-12"
    >
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 sm:mb-8">
        <div>
          <div className="mb-3 grid size-11 place-items-center rounded-lg bg-brand-tint text-brand-strong">
            <ClipboardList aria-hidden="true" className="size-6" />
          </div>
          <h1 className="text-[26px] leading-tight font-bold tracking-tight">
            Vendor applications
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
            Review applicants who want to sell at a Palenque market.
          </p>
        </div>
        <button
          type="button"
          disabled={applications.working}
          onClick={applications.refresh}
          className="action action-secondary"
        >
          <RefreshCw aria-hidden="true" className="size-4" /> Refresh
        </button>
      </div>

      <section
        aria-label="Application queue"
        className="rounded-lg border border-border bg-white"
      >
        <div className="flex flex-col gap-4 px-4 py-4 sm:px-6 xl:flex-row xl:items-center xl:justify-between">
          <div
            className="flex flex-wrap items-center gap-1.5"
            aria-label="Filter by status"
            role="group"
          >
            {applicationFilters.map((filter) => (
              <button
                key={filter.value}
                type="button"
                aria-pressed={applications.status === filter.value}
                onClick={() => applications.selectStatus(filter.value)}
                className={`inline-flex min-h-10 items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-medium sm:px-3.5 sm:text-sm ${applications.status === filter.value ? "border-brand-line bg-brand-tint text-brand-strong" : "border-transparent text-muted hover:bg-surface hover:text-ink"}`}
              >
                {filter.label}
                {applications.data && (
                  <span
                    className={`rounded-full px-1.5 text-xs ${applications.status === filter.value ? "bg-white" : "bg-surface"}`}
                  >
                    {applications.data.counts[filter.value]}
                  </span>
                )}
              </button>
            ))}
          </div>

          <ApplicationSearch
            value={applications.draft}
            suggestions={applications.data?.suggestions ?? []}
            suggestionsOpen={applications.suggestionsOpen}
            onChange={applications.setDraft}
            onSuggestionsOpen={applications.setSuggestionsOpen}
            onSearch={applications.submitSearch}
          />
        </div>

        {applications.error && (
          <div className="mx-4 mb-4 sm:mx-6">
            <Notice>
              {applications.error}{" "}
              <button
                type="button"
                onClick={applications.refresh}
                className="font-medium underline"
              >
                Try again
              </button>
            </Notice>
          </div>
        )}

        {applications.data?.suggested_query && !applications.working && (
          <p className="border-t border-border px-4 py-3 text-muted sm:px-6">
            Showing results for{" "}
            <button
              type="button"
              className="action-text font-semibold"
              onClick={() =>
                applications.submitSearch(
                  applications.data?.suggested_query ?? "",
                )
              }
            >
              {applications.data.suggested_query}
            </button>
            .
          </p>
        )}

        <div aria-busy={applications.working}>
          {!applications.data && applications.working && (
            <ApplicationsSkeleton />
          )}

          {applications.data?.applications.length ? (
            <>
              <ApplicationsTable
                applications={applications.data.applications}
                queryString={applications.queryString}
              />
              <ApplicationPagination
                page={applications.page}
                total={applications.data.total}
                working={applications.working}
                onPageChange={applications.selectPage}
              />
            </>
          ) : (
            applications.data && (
              <div className="border-t border-border">
                <EmptyState
                  icon={applications.search ? SearchX : ClipboardList}
                  title={
                    applications.search
                      ? "No matching applications"
                      : applications.status === "submitted"
                        ? "No applications to review"
                        : "No applications in this view"
                  }
                  description={
                    applications.search
                      ? "Try an applicant’s name, market, or application number."
                      : applications.status === "submitted"
                        ? "New vendor applications will appear here when shoppers submit them."
                        : "Choose another status to check for applications."
                  }
                >
                  {applications.search && (
                    <button
                      className="action action-secondary"
                      type="button"
                      onClick={() => applications.submitSearch("")}
                    >
                      Clear search
                    </button>
                  )}
                </EmptyState>
              </div>
            )
          )}
        </div>
      </section>
    </main>
  );
}
