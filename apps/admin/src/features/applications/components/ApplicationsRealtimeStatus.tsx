import { Notice } from "@/components/ui/Notice";
import { useApplicationsRealtime } from "@/hooks/useApplicationsRealtime";

export function ApplicationsRealtimeStatus() {
  const realtime = useApplicationsRealtime();

  return (
    <>
      {realtime.connection === "disconnected" && (
        <div className="mx-auto mt-4 max-w-7xl px-4 sm:px-8">
          <Notice>
            Live updates are disconnected. Use Refresh to check for
            applications.{" "}
            <button
              type="button"
              onClick={realtime.reconnect}
              className="font-medium underline"
            >
              Reconnect
            </button>
          </Notice>
        </div>
      )}
      {realtime.notification && (
        <div className="fixed right-4 bottom-4 left-4 z-30 mx-auto max-w-md shadow-sm">
          <Notice tone="success">{realtime.notification}</Notice>
        </div>
      )}
    </>
  );
}
