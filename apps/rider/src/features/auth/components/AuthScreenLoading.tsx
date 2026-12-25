import { ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { themeColors } from "@palenque/design-tokens";

export function AuthScreenLoading() {
  return (
    <SafeAreaView className="flex-1 items-center justify-center bg-white">
      <ActivityIndicator color={themeColors.primary} />
    </SafeAreaView>
  );
}
