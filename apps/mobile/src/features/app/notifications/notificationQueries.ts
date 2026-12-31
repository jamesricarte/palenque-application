import { supabase } from "@/src/config/supabaseClient";

export type InboxAudience = "consumer" | "vendor";
export type NotificationFilter = "All" | "Unread";

const pageSize = 20;

export async function fetchNotifications({
  userId,
  audience,
  filter,
  cursor,
  signal,
}: {
  userId: string;
  audience: InboxAudience;
  filter: NotificationFilter;
  cursor: number | null;
  signal: AbortSignal;
}) {
  let query = supabase
    .from("notifications")
    .select("id, type, title, body, read_at, created_at")
    .eq("user_id", userId)
    .eq("audience", audience)
    .order("id", { ascending: false })
    .limit(pageSize + 1)
    .abortSignal(signal);

  if (filter === "Unread") query = query.is("read_at", null);
  if (cursor !== null) query = query.lt("id", cursor);

  const { data, error } = await query;

  if (error) throw error;

  return {
    rows: data.slice(0, pageSize),
    nextCursor: data.length > pageSize ? data[pageSize - 1].id : undefined,
  };
}

export type InboxNotification = Awaited<
  ReturnType<typeof fetchNotifications>
>["rows"][number];
