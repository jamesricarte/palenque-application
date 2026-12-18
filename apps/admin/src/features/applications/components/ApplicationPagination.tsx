import { ChevronLeft, ChevronRight } from "lucide-react";
import { pageSize } from "@/constants/applications";

type ApplicationPaginationProps = {
  page: number;
  total: number;
  working: boolean;
  onPageChange: (page: number) => void;
};

export function ApplicationPagination({
  page,
  total,
  working,
  onPageChange,
}: ApplicationPaginationProps) {
  const first = Math.min((page - 1) * pageSize + 1, total);
  const last = Math.min(page * pageSize, total);
  const pages = Math.ceil(total / pageSize);

  return (
    <nav
      aria-label="Application pages"
      className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3.5 sm:px-6"
    >
      <p className="text-xs text-muted">
        Showing {first}–{last} of {total}
      </p>
      {pages > 1 && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Previous page"
            disabled={page <= 1 || working}
            className="action action-secondary size-10 min-h-10 px-0"
            onClick={() => onPageChange(page - 1)}
          >
            <ChevronLeft aria-hidden="true" className="size-4" />
          </button>
          <span className="min-w-10 text-center text-xs text-muted">
            {page} / {pages}
          </span>
          <button
            type="button"
            aria-label="Next page"
            disabled={page >= pages || working}
            className="action action-secondary size-10 min-h-10 px-0"
            onClick={() => onPageChange(page + 1)}
          >
            <ChevronRight aria-hidden="true" className="size-4" />
          </button>
        </div>
      )}
    </nav>
  );
}
