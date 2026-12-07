import {
  ArrowLeft,
  ChevronRight,
  ClipboardCheck,
  ClipboardX,
  Store,
  UserRound,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { EmptyState } from "@/components/ui/EmptyState";
import { Notice } from "@/components/ui/Notice";
import { ApplicantAvatar } from "@/features/applications/components/ApplicantAvatar";
import { ApplicationDetailSkeleton } from "@/features/applications/components/ApplicationDetailSkeleton";
import { ApplicationStatus } from "@/features/applications/components/ApplicationStatus";
import { ApproveApplicationModal } from "@/features/applications/components/ApproveApplicationModal";
import { useApplication } from "@/features/applications/hooks/useApplication";
import { formatDate } from "@/utils/formatDate";
import { formatPhone } from "@/utils/formatPhone";

export function ApplicationDetailRoute() {
  const parameters = useParams();

  return <ApplicationDetailPage key={parameters.id} />;
}

function ApplicationDetailPage() {
  const detail = useApplication();
  const application = detail.application;

  return (
    <main
      id="main-content"
      className="mx-auto w-full max-w-7xl px-4 py-7 sm:px-8 sm:py-10 lg:py-12"
    >
      <nav
        aria-label="Breadcrumb"
        className="mb-5 flex flex-wrap items-center gap-2 text-sm text-muted"
      >
        <Link
          to={detail.back}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-lg font-medium text-brand-strong hover:underline"
        >
          <ArrowLeft aria-hidden="true" className="size-4" /> Vendor
          applications
        </Link>
        <ChevronRight aria-hidden="true" className="size-3.5" />
        <span aria-current="page">
          {application
            ? `Application #${application.id}`
            : "Application details"}
        </span>
      </nav>

      {detail.missing ? (
        <section className="rounded-lg border border-border bg-white">
          <EmptyState
            icon={ClipboardX}
            title="Application not found"
            description="This application may have been removed or the link may be incorrect."
          >
            <Link to={detail.back} className="action action-secondary">
              Back to applications
            </Link>
          </EmptyState>
        </section>
      ) : (
        <>
          {detail.error && (
            <div className="mb-4">
              <Notice>
                {detail.error}{" "}
                <button
                  type="button"
                  className="font-medium underline"
                  onClick={detail.retry}
                >
                  Try again
                </button>
              </Notice>
            </div>
          )}

          {!application && detail.loading && <ApplicationDetailSkeleton />}

          {application && (
            <>
              {detail.approved && (
                <div className="mb-4">
                  <Notice tone="success">
                    Application approved. The applicant now has access to the
                    vendor dashboard.
                  </Notice>
                </div>
              )}

              <section
                aria-labelledby="application-title"
                className="mb-4 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border bg-white px-5 py-6 sm:px-6"
              >
                <div className="flex min-w-0 items-center gap-4">
                  <ApplicantAvatar name={application.applicant_name} large />
                  <div className="min-w-0">
                    <p className="text-xs text-muted">
                      Application #{application.id}
                    </p>
                    <h1
                      id="application-title"
                      className="mt-0.5 text-[26px] leading-tight font-bold tracking-tight break-words"
                    >
                      {application.applicant_name || "Unnamed applicant"}
                    </h1>
                  </div>
                </div>
                <ApplicationStatus status={application.status} />
              </section>

              <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_21rem]">
                <div className="grid gap-4">
                  <section className="rounded-lg border border-border bg-white px-5 py-5 sm:px-6">
                    <h2 className="mb-5 flex items-center gap-2.5 text-lg font-semibold">
                      <UserRound
                        aria-hidden="true"
                        className="size-5 text-brand-strong"
                      />{" "}
                      Applicant details
                    </h2>
                    <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
                      <div>
                        <dt className="mb-1 text-xs font-medium text-muted">
                          Full name
                        </dt>
                        <dd className="break-words">
                          {application.applicant_name || "Not provided"}
                        </dd>
                      </div>
                      <div>
                        <dt className="mb-1 text-xs font-medium text-muted">
                          Mobile number
                        </dt>
                        <dd>{formatPhone(application.phone)}</dd>
                      </div>
                      <div>
                        <dt className="mb-1 text-xs font-medium text-muted">
                          Email
                        </dt>
                        <dd className="break-words">
                          {application.email || "Not provided"}
                        </dd>
                      </div>
                      <div>
                        <dt className="mb-1 text-xs font-medium text-muted">
                          Birth date
                        </dt>
                        <dd>{formatDate(application.birth_date)}</dd>
                      </div>
                    </dl>
                  </section>

                  <section className="rounded-lg border border-border bg-white px-5 py-5 sm:px-6">
                    <h2 className="mb-5 flex items-center gap-2.5 text-lg font-semibold">
                      <Store
                        aria-hidden="true"
                        className="size-5 text-brand-strong"
                      />{" "}
                      Market details
                    </h2>
                    <dl className="grid gap-5">
                      <div>
                        <dt className="mb-1 text-xs font-medium text-muted">
                          Selected market
                        </dt>
                        <dd>
                          {application.market_name || "Market unavailable"}
                        </dd>
                      </div>
                      {application.description && (
                        <div>
                          <dt className="mb-1 text-xs font-medium text-muted">
                            Description
                          </dt>
                          <dd className="leading-relaxed break-words whitespace-pre-wrap">
                            {application.description}
                          </dd>
                        </div>
                      )}
                    </dl>
                  </section>
                </div>

                <section className="rounded-lg border border-border bg-white px-5 py-5 sm:px-6">
                  <h2 className="mb-5 flex items-center gap-2.5 text-lg font-semibold">
                    <ClipboardCheck
                      aria-hidden="true"
                      className="size-5 text-brand-strong"
                    />{" "}
                    Review
                  </h2>
                  <dl className="grid gap-4">
                    <div>
                      <dt className="mb-1 text-xs font-medium text-muted">
                        Submitted
                      </dt>
                      <dd>
                        <time dateTime={application.created_at}>
                          {formatDate(application.created_at, true)}
                        </time>
                      </dd>
                    </div>
                    {application.reviewed_at && (
                      <div>
                        <dt className="mb-1 text-xs font-medium text-muted">
                          Reviewed
                        </dt>
                        <dd>
                          <time dateTime={application.reviewed_at}>
                            {formatDate(application.reviewed_at, true)}
                          </time>
                        </dd>
                      </div>
                    )}
                    {application.rejected_reason && (
                      <div>
                        <dt className="mb-1 text-xs font-medium text-muted">
                          Rejection reason
                        </dt>
                        <dd className="leading-relaxed break-words">
                          {application.rejected_reason}
                        </dd>
                      </div>
                    )}
                  </dl>
                  {application.status === "submitted" && (
                    <button
                      type="button"
                      onClick={() => detail.setApprovalOpen(true)}
                      className="action action-primary mt-5 w-full"
                    >
                      Approve application
                    </button>
                  )}
                </section>
              </div>

              {/* Modals */}
              {detail.approvalOpen && application.status === "submitted" && (
                <ApproveApplicationModal
                  application={application}
                  onClose={() => detail.setApprovalOpen(false)}
                  onApproved={detail.completeApproval}
                />
              )}
            </>
          )}
        </>
      )}
    </main>
  );
}
