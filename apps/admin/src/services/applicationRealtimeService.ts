import { supabase } from "@/config/supabase";
import type {
  ApplicationChange,
  ApplicationConnection,
} from "@/types/applicationRealtime";

type SubscriptionCallbacks = {
  onChange: (change: ApplicationChange) => void;
  onConnection: (connection: ApplicationConnection) => void;
};

export function subscribeToApplicationChanges(
  token: string,
  callbacks: SubscriptionCallbacks,
) {
  const client = supabase;
  let active = true;
  let channel: ReturnType<NonNullable<typeof client>["channel"]> | null = null;

  callbacks.onConnection("connecting");

  if (!client) {
    callbacks.onConnection("disconnected");
    return () => {
      active = false;
    };
  }

  void client.realtime
    .setAuth(token)
    .then(() => {
      if (!active) return;

      channel = client
        .channel(`admin-vendor-applications:${crypto.randomUUID()}`)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "vendor_applications" },
          (payload) => {
            if (!active) return;

            const row =
              payload.eventType === "DELETE" ? payload.old : payload.new;
            const id = Number(row.id);

            callbacks.onChange({
              type: payload.eventType,
              id: Number.isSafeInteger(id) && id > 0 ? id : null,
            });
          },
        )
        .subscribe((status) => {
          if (!active) return;

          if (status === "SUBSCRIBED") callbacks.onConnection("live");
          else callbacks.onConnection("disconnected");
        });
    })
    .catch(() => {
      if (active) callbacks.onConnection("disconnected");
    });

  return () => {
    active = false;
    if (channel) void client.removeChannel(channel).catch(() => undefined);
  };
}
