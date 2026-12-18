import { CheckCircle2, Clock3, XCircle } from "lucide-react";
import { statusLabels } from "@/constants/applications";
import type { ApplicationStatus as Status } from "@palenque/shared-types";

const styles = {
  submitted: { icon: Clock3, className: "bg-brand-tint text-brand-strong" },
  approved: { icon: CheckCircle2, className: "bg-market-tint text-market-ink" },
  rejected: { icon: XCircle, className: "bg-danger-tint text-danger" },
};

export function ApplicationStatus({ status }: { status: Status }) {
  const appearance = styles[status];
  const Icon = appearance.icon;

  return (
    <span
      className={`inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${appearance.className}`}
    >
      <Icon aria-hidden="true" className="size-3.5" />
      {statusLabels[status]}
    </span>
  );
}
