import type { SupabaseClient } from "@supabase/supabase-js";

export type NotificationClient = SupabaseClient;
export type NotificationAudience = "consumer" | "vendor" | "rider";
export type NotificationApplication = "mobile" | "rider";

export type NotificationRecord = {
  id: number;
  audience: NotificationAudience;
  type: string;
  title: string;
  body: string;
  entity_id: number | null;
  read_at: string | null;
  created_at: string;
};

export type NotificationDestination = Pick<
  NotificationRecord,
  "id" | "audience" | "type" | "entity_id"
>;
