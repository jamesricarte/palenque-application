import { ShieldAlert, WifiOff } from "lucide-react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { ApplicationDetailRoute } from "@/app/applications/detail";
import { ApplicationsPage } from "@/app/applications/page";
import { Layout } from "@/app/layout";
import { LoginPage } from "@/app/login/page";
import { Brand } from "@/components/ui/Brand";
import { EmptyState } from "@/components/ui/EmptyState";
import { Spinner } from "@/components/ui/Spinner";
import { AdminQueryProvider } from "@/providers/AdminQueryProvider";
import { ApplicationRealtimeProvider } from "@/providers/ApplicationRealtimeProvider";
import { useAuth } from "@/hooks/useAuth";

export function App() {
  const auth = useAuth();
  const location = useLocation();

  if (auth.state.status === "loading") {
    return (
      <main className="grid min-h-dvh place-items-center">
        <p role="status" className="flex items-center gap-2 text-muted">
          <Spinner /> Verifying your session…
        </p>
      </main>
    );
  }

  if (auth.state.status === "denied" || auth.state.status === "unavailable") {
    return <SessionProblem key={auth.state.status} />;
  }

  if (auth.state.status === "signed-out") {
    if (location.pathname !== "/login") {
      return (
        <Navigate
          replace
          to="/login"
          state={{ from: `${location.pathname}${location.search}` }}
        />
      );
    }

    return <LoginPage message={auth.state.message} />;
  }

  const from = location.state?.from;
  const destination =
    typeof from === "string" && /^\/applications(?:\/|\?|$)/.test(from)
      ? from
      : "/applications";

  return (
    <Routes>
      <Route
        element={
          <AdminQueryProvider key={auth.state.admin.id}>
            <ApplicationRealtimeProvider>
              <Layout />
            </ApplicationRealtimeProvider>
          </AdminQueryProvider>
        }
      >
        <Route path="/applications" element={<ApplicationsPage />} />
        <Route path="/applications/:id" element={<ApplicationDetailRoute />} />
      </Route>
      <Route path="/login" element={<Navigate replace to={destination} />} />
      <Route path="*" element={<Navigate replace to="/applications" />} />
    </Routes>
  );
}

function SessionProblem() {
  const auth = useAuth();
  const denied = auth.state.status === "denied";

  if (auth.state.status !== "denied" && auth.state.status !== "unavailable")
    return null;

  return (
    <main className="mx-auto grid min-h-dvh max-w-xl content-center gap-5 px-4 py-8 sm:px-8">
      <div className="justify-self-center">
        <Brand />
      </div>
      <section className="rounded-lg border border-border bg-white">
        <EmptyState
          icon={denied ? ShieldAlert : WifiOff}
          title={
            denied ? "Admin access required" : "Couldn’t connect to Palenque"
          }
          description={auth.state.message}
        >
          <div className="flex flex-wrap justify-center gap-2">
            {!denied && (
              <button
                type="button"
                onClick={auth.retry}
                className="action action-primary"
              >
                Try again
              </button>
            )}
            <button
              type="button"
              onClick={() => void auth.logout().catch(auth.retry)}
              className="action action-secondary"
            >
              Use another account
            </button>
          </div>
        </EmptyState>
      </section>
    </main>
  );
}
