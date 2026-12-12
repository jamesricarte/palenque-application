import { Ionicons } from "@expo/vector-icons";
import { Text, View } from "react-native";

import { themeColors } from "@/src/constants/theme";

export const AddressMapUnavailable = () => (
  <View
    className="h-[260px] items-center justify-center gap-3 rounded-lg border border-border bg-surface px-6"
    accessibilityRole="alert"
  >
    <Ionicons name="map-outline" size={36} color={themeColors.muted} />
    <Text className="text-center text-base font-semibold text-ink">
      The map is unavailable right now
    </Text>
    <Text className="text-center font-sans text-sm leading-5 text-muted">
      Try again later to choose your location.
    </Text>
  </View>
);
