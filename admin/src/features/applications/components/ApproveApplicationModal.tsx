import { Store } from "lucide-react";
import { Notice } from "@/components/ui/Notice";
import { Spinner } from "@/components/ui/Spinner";
import { useApproveApplication } from "@/features/applications/hooks/modals/useApproveApplication";
import type { ApplicationDetail } from "@/types/applications";

type ApproveApplicationModalProps = {
  application: ApplicationDetail;
  onClose: () => void;
  onApproved: (value: ApplicationDetail) => void;
};

export function ApproveApplicationModal({
  application,
  onClose,
  onApproved,
}: ApproveApplicationModalProps) {
  const modal = useApproveApplication(application.id, onApproved);

  return (
    <dialog
      ref={modal.dialog}
      aria-labelledby="approval-title"
      aria-describedby="approval-description"
      onCancel={(event) => {
        event.preventDefault();
        if (!modal.busy) onClose();
      }}
      onClick={(event) => {
        if (!modal.busy && event.target === event.currentTarget) onClose();
      }}
      className="fixed inset-0 m-auto max-h-dvh w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-lg border border-border bg-white p-0 text-ink shadow-xl backdrop:bg-overlay/55"
    >
      <div className="p-6">
        <span className="mb-4 grid size-11 place-items-center rounded-lg bg-market-tint text-market-ink">
          <Store aria-hidden="true" className="size-5" />
        </span>
        <h2
          id="approval-title"
          className="text-xl font-semibold tracking-tight"
        >
          Approve vendor application?
        </h2>
        <p
          id="approval-description"
          className="mt-2 leading-relaxed text-muted"
        >
          {application.applicant_name || "This applicant"} will gain access to
          the vendor dashboard for{" "}
          {application.market_name || "their selected market"}.
        </p>
        {modal.error && (
          <div className="mt-4">
            <Notice>{modal.error}</Notice>
          </div>
        )}

        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            autoFocus
            disabled={modal.busy}
            onClick={onClose}
            className="action action-secondary"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={modal.busy}
            onClick={modal.approve}
            className="action action-primary"
          >
            {modal.busy && <Spinner />}
            {modal.busy ? "Approving…" : "Approve application"}
          </button>
        </div>
      </div>
    </dialog>
  );
}
