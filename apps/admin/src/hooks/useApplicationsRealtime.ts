import { useContext } from "react";
import { ApplicationRealtimeContext } from "@/providers/applicationRealtimeContext";

export function useApplicationsRealtime() {
  const updates = useContext(ApplicationRealtimeContext);
  if (!updates) throw new Error("Application realtime provider is required.");

  return updates;
}
