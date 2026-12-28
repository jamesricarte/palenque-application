import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { applicationFilters, pageSize } from "@/constants/applications";
import { applicationPageKey } from "@/features/applications/applicationQueries";
import { useAuth } from "@/hooks/useAuth";
import { listApplications } from "@/services/applicationService";
import type { ApplicationFilter } from "@/types/applications";

export function useApplications() {
  const auth = useAuth();
  const queryClient = useQueryClient();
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
  const session = auth.state.status === "authorized" ? auth.state : null;
  const adminId = session?.admin.id;
  const previousStatus = useRef(status);

  const [draft, setDraft] = useState(search);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);

  const applications = useQuery({
    queryKey: applicationPageKey(adminId, status, search, page),
    enabled: Boolean(session),
    staleTime: status === "all" || status === "submitted" ? 10_000 : 60_000,
    gcTime: 10 * 60_000,
    retry: false,
    networkMode: "always",
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    queryFn: async ({ signal }) => {
      if (!session) throw new Error("An admin session is required.");

      try {
        return await listApplications(
          session.token,
          { status, search, page, suggestions: search.length > 1 },
          signal,
        );
      } catch (failure) {
        if (!signal.aborted) auth.handleAccessError(failure);
        throw failure;
      }
    },
  });

  const total = applications.data?.total;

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
    if (previousStatus.current === status) return;

    previousStatus.current = status;
    void queryClient.invalidateQueries(
      {
        queryKey: applicationPageKey(adminId, status, search, page),
        exact: true,
      },
      { cancelRefetch: false },
    );
  }, [adminId, page, queryClient, search, status]);

  useEffect(() => {
    if (total === undefined || page <= Math.max(1, Math.ceil(total / pageSize))) {
      return;
    }

    setParameters(
      (existing) => {
        const next = new URLSearchParams(existing);
        next.delete("page");
        return next;
      },
      { replace: true, preventScrollReset: true },
    );
  }, [page, setParameters, total]);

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
    data: applications.data,
    loading: applications.isPending,
    refreshing: applications.isFetching,
    error: applications.error?.message ?? "",
    submitSearch,
    suggestionsOpen:
      suggestionsOpen && !applications.isPending && draft.trim() === search,
    setSuggestionsOpen,
    selectStatus: (value: ApplicationFilter) => updateQuery(value, draft),
    selectPage: (value: number) => updateQuery(status, search, value),
    refresh: () => void applications.refetch({ cancelRefetch: false }),
  };
}
