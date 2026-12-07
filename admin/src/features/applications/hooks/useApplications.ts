import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { applicationFilters, pageSize } from "@/constants/applications";
import { useApplicationsRealtime } from "@/hooks/useApplicationsRealtime";
import { useAuth } from "@/hooks/useAuth";
import { listApplications } from "@/services/applicationService";
import type { ApplicationFilter, ApplicationList } from "@/types/applications";

export function useApplications() {
  const auth = useAuth();
  const realtime = useApplicationsRealtime();
  const realtimeRevision = realtime.changes.revision;
  const [parameters, setParameters] = useSearchParams();
  const rawStatus = parameters.get("status");
  const status =
    applicationFilters.find((filter) => filter.value === rawStatus)?.value ??
    "all";
  const search = parameters.get("q")?.trim().slice(0, 100) ?? "";
  const rawPage = Number(parameters.get("page")) || 1;
  const page = Number.isSafeInteger(rawPage)
    ? Math.min(10_000, Math.max(1, rawPage))
    : 1;
  const token = auth.state.status === "authorized" ? auth.state.token : null;
  const handleAccessError = auth.handleAccessError;

  const [draft, setDraft] = useState(search);
  const [data, setData] = useState<ApplicationList | null>(null);
  const [working, setWorking] = useState(true);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    setDraft(search);
  }, [search]);

  useEffect(() => {
    const trimmed = draft.trim();
    if (trimmed === search) return;

    const timer = window.setTimeout(() => {
      setParameters(
        (existing) => {
          const next = new URLSearchParams(existing);
          if (trimmed) next.set("q", trimmed);
          else next.delete("q");
          next.delete("page");
          return next;
        },
        { replace: true, preventScrollReset: true },
      );
    }, 300);

    return () => window.clearTimeout(timer);
  }, [draft, search, setParameters]);

  useEffect(() => {
    if (!token) return;

    const request = new AbortController();
    setError("");
    setWorking(true);

    void listApplications(
      token,
      { status, search, page, suggestions: search.length > 1 },
      request.signal,
    )
      .then((result) => {
        if (request.signal.aborted) return;

        if (page > Math.max(1, Math.ceil(result.total / pageSize))) {
          setParameters(
            (existing) => {
              const next = new URLSearchParams(existing);
              next.delete("page");
              return next;
            },
            { replace: true, preventScrollReset: true },
          );
        } else {
          setData(result);
        }
      })
      .catch((failure: unknown) => {
        if (request.signal.aborted || handleAccessError(failure)) return;
        setError(
          failure instanceof Error
            ? failure.message
            : "Couldn't load vendor applications.",
        );
      })
      .finally(() => {
        if (!request.signal.aborted) setWorking(false);
      });

    return () => request.abort();
  }, [
    handleAccessError,
    page,
    reload,
    realtimeRevision,
    search,
    setParameters,
    status,
    token,
  ]);

  const updateQuery = (
    nextStatus: ApplicationFilter,
    nextSearch: string,
    nextPage = 1,
  ) => {
    const next = new URLSearchParams();

    if (nextStatus !== "all") next.set("status", nextStatus);
    if (nextSearch.trim()) next.set("q", nextSearch.trim());
    if (nextPage > 1) next.set("page", String(nextPage));

    if (next.toString() !== parameters.toString())
      setParameters(next, { preventScrollReset: true });
  };

  const submitSearch = (value: string) => {
    setDraft(value);
    setSuggestionsOpen(false);
    updateQuery(status, value);
  };

  return {
    status,
    search,
    draft,
    page,
    queryString: parameters.toString(),
    setDraft,
    data,
    working,
    error,
    submitSearch,
    suggestionsOpen: suggestionsOpen && !working && draft.trim() === search,
    setSuggestionsOpen,
    selectStatus: (value: ApplicationFilter) => updateQuery(value, draft),
    selectPage: (value: number) => updateQuery(status, search, value),
    refresh: () => setReload((count) => count + 1),
  };
}
