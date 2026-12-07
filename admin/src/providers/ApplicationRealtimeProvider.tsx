import type { ReactNode } from "react";
import { useApplicationUpdates } from "@/features/applications/hooks/useApplicationUpdates";
import { ApplicationRealtimeContext } from "@/providers/applicationRealtimeContext";

export function ApplicationRealtimeProvider({
  children,
}: {
  children: ReactNode;
}) {
  const updates = useApplicationUpdates();

  return (
    <ApplicationRealtimeContext.Provider value={updates}>
      {children}
    </ApplicationRealtimeContext.Provider>
  );
}
