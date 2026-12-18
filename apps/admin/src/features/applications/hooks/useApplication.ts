import { useEffect, useState } from "react";
import { useLocation, useParams } from "react-router-dom";
import { useApplicationsRealtime } from "@/hooks/useApplicationsRealtime";
import { useAuth } from "@/hooks/useAuth";
import { AdminApiError } from "@/services/adminApi";
import { getApplication } from "@/services/applicationService";
import type { ApplicationDetail } from "@/types/applications";

export function useApplication() {
  const { id } = useParams();
  const location = useLocation();
  const auth = useAuth();
  const realtime = useApplicationsRealtime();
  const realtimeChanges = realtime.changes;
  const token = auth.state.status === "authorized" ? auth.state.token : "";
  const handleAccessError = auth.handleAccessError;
  const parsedId = id && /^\d+$/.test(id) ? Number(id) : NaN;
  const applicationId =
    Number.isSafeInteger(parsedId) && parsedId > 0 ? parsedId : null;

  const [result, setResult] = useState<ApplicationDetail | null>(null);
  const [error, setError] = useState("");
  const [missing, setMissing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);
  const [approvalOpen, setApprovalOpen] = useState(false);
  const [approvedId, setApprovedId] = useState<number | null>(null);

  useEffect(() => {
    if (
      realtimeChanges.revision > 0 &&
      applicationId &&
      (realtimeChanges.applicationIds === null ||
        realtimeChanges.applicationIds.includes(applicationId))
    ) {
      setReload((current) => current + 1);
    }
  }, [applicationId, realtimeChanges]);

  useEffect(() => {
    if (!applicationId || !token) return;

    const request = new AbortController();

    setLoading(true);
    setMissing(false);
    setError("");
    void getApplication(token, applicationId, request.signal)
      .then((value) => {
        if (!request.signal.aborted) setResult(value);
      })
      .catch((failure: unknown) => {
        if (request.signal.aborted || handleAccessError(failure)) return;

        if (failure instanceof AdminApiError && failure.status === 404) {
          setMissing(true);
          setResult(null);
        } else {
          setError(
            failure instanceof Error
              ? failure.message
              : "Couldn't load this application.",
          );
        }
      })
      .finally(() => {
        if (!request.signal.aborted) setLoading(false);
      });

    return () => request.abort();
  }, [applicationId, handleAccessError, reload, token]);

  const application = result?.id === applicationId ? result : null;

  const completeApproval = (value: ApplicationDetail) => {
    setResult(value);
    setApprovedId(value.id);
    setApprovalOpen(false);
    setReload((count) => count + 1);
  };

  return {
    application,
    missing: !applicationId || missing,
    error,
    loading,
    back: `/applications${location.search}`,
    retry: () => setReload((count) => count + 1),
    approvalOpen,
    setApprovalOpen,
    approved: approvedId === applicationId,
    completeApproval,
  };
}
