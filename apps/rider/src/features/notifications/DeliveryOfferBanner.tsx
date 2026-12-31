import { Bell, X } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { themeColors } from "@palenque/design-tokens";
import type { NotificationRecord } from "@palenque/native-notifications";

type Props = {
  offer: NotificationRecord;
  onOpen: () => void;
  onDismiss: () => void;
};

export function DeliveryOfferBanner({ offer, onOpen, onDismiss }: Props) {
  const insets = useSafeAreaInsets();

  return (
    <View
      className="absolute left-4 right-4 z-50 flex-row items-center rounded-xl border border-white-600 bg-white shadow-md"
      style={{ top: insets.top + 8 }}
      accessibilityLiveRegion="polite"
    >
      <Pressable
        accessibilityRole="button"
        accessibilityHint="Opens the delivery request"
        className="flex-1 flex-row items-center gap-3 p-4"
        onPress={onOpen}
      >
        <Bell size={22} color={themeColors.primary} />
        <View className="flex-1">
          <Text className="font-semibold text-brandBlack-500">
            {offer.title}
          </Text>
          <Text className="font-sans text-sm text-white-700">{offer.body}</Text>
        </View>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Dismiss delivery alert"
        className="p-3"
        onPress={onDismiss}
      >
        <X size={20} color={themeColors.text} />
      </Pressable>
    </View>
  );
}
