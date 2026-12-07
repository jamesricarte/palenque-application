import { AlertCircle, CheckCircle2 } from "lucide-react";
import type { ReactNode } from "react";

type NoticeProps = {
  children: ReactNode;
  tone?: "error" | "success";
};

export function Notice({ children, tone = "error" }: NoticeProps) {
  const success = tone === "success";
  const Icon = success ? CheckCircle2 : AlertCircle;

  return (
    <div
      role={success ? "status" : "alert"}
      className={`flex items-start gap-2.5 rounded-lg px-4 py-3 leading-relaxed ${success ? "bg-market-tint text-market-ink" : "bg-danger-tint text-danger"}`}
    >
      <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <div>{children}</div>
    </div>
  );
}
