import { ClipboardList, LogOut } from "lucide-react";
import { NavLink, Outlet } from "react-router-dom";
import { Brand } from "@/components/ui/Brand";
import { Notice } from "@/components/ui/Notice";
import { Spinner } from "@/components/ui/Spinner";
import { useLayout } from "@/features/layout/hooks/useLayout";
import { ApplicationsRealtimeStatus } from "@/features/applications/components/ApplicationsRealtimeStatus";
import { formatPhone } from "@/utils/formatPhone";

export function Layout() {
  const layout = useLayout();

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-20 focus:rounded-lg focus:bg-white focus:p-3"
      >
        Skip to applications
      </a>

      <header className="border-b border-border bg-white">
        <div className="mx-auto grid min-h-16 max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 px-4 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:gap-x-6 sm:px-8">
          <Brand />

          <nav
            className="col-span-2 row-start-2 flex items-center border-t border-border/70 sm:col-span-1 sm:col-start-2 sm:row-start-1 sm:self-stretch sm:border-t-0"
            aria-label="Main"
          >
            <NavLink
              to="/applications"
              className="inline-flex min-h-12 items-center gap-2 whitespace-nowrap border-b-2 border-brand px-1 font-semibold text-brand-strong sm:min-h-16"
            >
              <ClipboardList aria-hidden="true" className="size-4" /> Vendor
              applications
            </NavLink>
          </nav>

          <div className="col-start-2 row-start-1 flex min-h-15 items-center justify-self-end gap-3 sm:col-start-3">
            {layout.phone && (
              <span className="hidden text-xs font-medium text-muted lg:block">
                {formatPhone(layout.phone)}
              </span>
            )}
            <button
              type="button"
              aria-label={layout.busy ? "Logging out" : "Log out"}
              disabled={layout.busy}
              onClick={layout.signOut}
              className="action action-secondary px-2.5 sm:px-4"
            >
              {layout.busy ? (
                <Spinner />
              ) : (
                <LogOut aria-hidden="true" className="size-4" />
              )}
              <span className="max-[380px]:sr-only">
                {layout.busy ? "Logging out…" : "Log out"}
              </span>
            </button>
          </div>
        </div>
      </header>

      {layout.error && (
        <div className="mx-auto mt-4 max-w-7xl px-4 sm:px-8">
          <Notice>{layout.error}</Notice>
        </div>
      )}

      <ApplicationsRealtimeStatus />

      <Outlet />
    </>
  );
}
