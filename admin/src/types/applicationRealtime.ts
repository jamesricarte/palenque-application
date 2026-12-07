export type ApplicationChange = {
  type: "INSERT" | "UPDATE" | "DELETE";
  id: number | null;
};

export type ApplicationConnection = "connecting" | "live" | "disconnected";

export type ApplicationUpdates = {
  revision: number;
  applicationIds: number[] | null;
};
