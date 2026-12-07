import { createContext } from "react";
import type {
  ApplicationConnection,
  ApplicationUpdates,
} from "@/types/applicationRealtime";

export type ApplicationRealtimeContextValue = {
  changes: ApplicationUpdates;
  connection: ApplicationConnection;
  notification: string | null;
  reconnect: () => void;
};

export const ApplicationRealtimeContext =
  createContext<ApplicationRealtimeContextValue | null>(null);
