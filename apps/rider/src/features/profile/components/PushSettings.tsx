import { themeColors } from "@palenque/design-tokens";
import { PushNotificationSetting } from "@palenque/native-ui";
import { Bell } from "lucide-react-native";

import { useNotifications } from "@/src/providers/NotificationProvider";

export function PushSettings() {
  const notifications = useNotifications();
  const push = notifications.push;

  if (!push.supported) return null;

  return (
    <PushNotificationSetting
      activeColor={themeColors.primary}
      icon={<Bell size={20} color={themeColors.primary} />}
      description="Get alerts on this device when a new delivery request arrives."
      enabled={push.enabled}
      optedIn={push.optedIn}
      pending={push.pending}
      permissionRequired={push.permissionRequired}
      error={push.error}
      onToggle={push.setEnabled}
      onOpenSettings={push.openSettings}
    />
  );
}
