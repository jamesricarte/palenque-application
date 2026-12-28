import { useQueryClient } from "@tanstack/react-query";
import { useEffect, type ReactNode } from "react";
import { applicationListKey } from "@/features/applications/applicationQueries";
import { useApplicationUpdates } from "@/features/applications/hooks/useApplicationUpdates";
import { ApplicationRealtimeContext } from "@/providers/applicationRealtimeContext";

export function ApplicationRealtimeProvider({
  children,
}: {
  children: ReactNode;
}) {
  const updates = useApplicationUpdates();
  const queryClient = useQueryClient();
  const revision = updates.changes.revision;

  useEffect(() => {
    if (revision === 0) return;

    void queryClient.invalidateQueries({ queryKey: applicationListKey });
  }, [queryClient, revision]);

  return (
    <ApplicationRealtimeContext.Provider value={updates}>
      {children}
    </ApplicationRealtimeContext.Provider>
  );
}
