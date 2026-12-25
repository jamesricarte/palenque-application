import { Store } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { themeColors } from "@/src/constants/theme";

type VendorAccessErrorProps = {
  message: string;
  onRetry: () => void;
  onReturn: () => void;
};

export function VendorAccessError({
  message,
  onRetry,
  onReturn,
}: VendorAccessErrorProps) {
  return (
    <SafeAreaView className="flex-1 items-center justify-center bg-white px-6">
      <View className="items-center">
        <Store size={40} color={themeColors.primary} />
        <Text className="mt-4 text-center text-lg font-semibold text-ink">
          Store unavailable
        </Text>
        <Text className="mt-2 text-center font-sans text-base text-muted">
          {message}
        </Text>
        <Pressable
          onPress={onRetry}
          className="mt-6 rounded-lg bg-primary-500 px-8 py-3"
        >
          <Text className="font-semibold text-base text-white">Retry</Text>
        </Pressable>
        <Pressable onPress={onReturn} className="mt-3 px-4 py-3">
          <Text className="font-medium text-base text-primary-500">
            Switch to shopping
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
