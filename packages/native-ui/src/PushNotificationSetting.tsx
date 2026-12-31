import type { ReactNode } from "react";
import { Pressable, Switch, Text, View } from "react-native";

type PushNotificationSettingProps = {
  description: string;
  enabled: boolean;
  optedIn: boolean;
  pending: boolean;
  permissionRequired: boolean;
  error: string | null;
  icon: ReactNode;
  activeColor: string;
  onToggle: (optedIn: boolean) => Promise<void>;
  onOpenSettings: () => void;
};

export function PushNotificationSetting({
  description,
  enabled,
  optedIn,
  pending,
  permissionRequired,
  error,
  icon,
  activeColor,
  onToggle,
  onOpenSettings,
}: PushNotificationSettingProps) {
  let status = optedIn ? "Paused on this device" : "Off on this device";

  if (enabled) status = "Active on this device";
  if (pending) status = "Updating this device…";

  return (
    <View className="mt-5 gap-3 rounded-lg border border-border bg-white p-4">
      <View className="flex-row items-center gap-3">
        <View className="h-10 w-10 items-center justify-center rounded-full bg-primary-50">
          {icon}
        </View>
        <View className="flex-1">
          <Text className="font-semibold text-base text-ink">
            Push notifications
          </Text>
          <Text className="mt-1 font-sans text-xs leading-5 text-muted">
            {description}
          </Text>
        </View>
        <Switch
          accessibilityLabel="Allow push notifications on this device"
          accessibilityState={{
            busy: pending,
            checked: optedIn,
            disabled: pending,
          }}
          disabled={pending}
          value={optedIn}
          trackColor={{ true: activeColor }}
          onValueChange={(nextOptIn) => {
            void onToggle(nextOptIn);
          }}
        />
      </View>
      <Text
        accessibilityLiveRegion="polite"
        className={`font-medium text-xs ${enabled && !pending ? "text-success" : "text-muted"}`}
      >
        {status}
      </Text>
      {error ? (
        <Text
          accessibilityRole="alert"
          className="font-sans text-xs leading-5 text-danger"
        >
          {error}
        </Text>
      ) : null}
      {optedIn && permissionRequired ? (
        <Pressable
          accessibilityRole="button"
          onPress={onOpenSettings}
          className="min-h-11 justify-center self-start"
        >
          <Text className="font-semibold text-sm text-primary-600">
            Open Android settings
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}
