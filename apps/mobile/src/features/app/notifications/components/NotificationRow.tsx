import {
  Bell,
  Bike,
  ClipboardList,
  ShieldCheck,
  Store,
} from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

import { themeColors } from "@/src/constants/theme";
import type { InboxNotification } from "@/src/features/app/notifications/notificationQueries";

const timestampFormat = new Intl.DateTimeFormat("en-PH", {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

function iconFor(type: string) {
  if (type.startsWith("account_")) return ShieldCheck;
  if (type === "vendor_application_status") return Store;
  if (type.startsWith("vendor_delivery_")) return Bike;
  if (type === "order_status" || type === "vendor_new_order")
    return ClipboardList;

  return Bell;
}

export function NotificationRow({
  notification,
  onPress,
}: {
  notification: InboxNotification;
  onPress: (id: number) => void;
}) {
  const unread = notification.read_at === null;
  const Icon = iconFor(notification.type);
  const timestamp = timestampFormat.format(new Date(notification.created_at));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${unread ? "Unread. " : ""}${notification.title}. ${notification.body} ${timestamp}`}
      onPress={() => onPress(notification.id)}
      className={`flex-row gap-3 border-b border-border px-4 py-4 ${
        unread ? "bg-primary-50" : "bg-white"
      }`}
    >
      <View
        className={`h-10 w-10 items-center justify-center rounded-full ${
          unread ? "bg-white" : "bg-primary-50"
        }`}
      >
        <Icon size={20} color={themeColors.primary} />
      </View>
      <View className="flex-1">
        <Text className="font-semibold text-base text-ink">
          {notification.title}
        </Text>
        <Text className="mt-1 font-sans text-sm leading-5 text-muted">
          {notification.body}
        </Text>
        <Text className="mt-2 font-sans text-xs text-muted">{timestamp}</Text>
      </View>
      {unread ? (
        <View className="mt-2 h-2 w-2 rounded-full bg-primary-500" />
      ) : null}
    </Pressable>
  );
}
