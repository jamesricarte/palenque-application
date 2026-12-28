import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { applicationListKey } from "@/features/applications/applicationQueries";
import { useAuth } from "@/hooks/useAuth";
import { approveApplication } from "@/services/applicationService";
import type { ApplicationDetail } from "@/types/applications";

export function useApproveApplication(
  applicationId: number,
  onApproved: (value: ApplicationDetail) => void,
) {
  const auth = useAuth();
  const queryClient = useQueryClient();
  const dialog = useRef<HTMLDialogElement>(null);
  const request = useRef<AbortController | null>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();

    return () => {
      request.current?.abort();
      element?.close();
    };
  }, []);

  const approve = async () => {
    if (auth.state.status !== "authorized" || request.current) return;

    const job = new AbortController();
    request.current = job;
    setBusy(true);
    setError("");

    try {
      const application = await approveApplication(
        auth.state.token,
        applicationId,
        job.signal,
      );

      void queryClient.invalidateQueries({ queryKey: applicationListKey });
      if (!job.signal.aborted) onApproved(application);
    } catch (failure) {
      if (job.signal.aborted || auth.handleAccessError(failure)) return;
      setError(
        failure instanceof Error
          ? failure.message
          : "Couldn't approve this application.",
      );
    } finally {
      request.current = null;
      if (!job.signal.aborted) setBusy(false);
    }
  };

  return { dialog, busy, error, approve };
}
