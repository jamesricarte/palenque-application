import { X } from "lucide-react-native";
import {
  ActivityIndicator,
  Animated,
  Modal,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { themeColors } from "@/src/constants/theme";
import type { QuickAddProduct } from "@/src/features/app/consumer-tabs/home/quickAddHomeProduct";
import { useHomeProductPortionSheet } from "@/src/features/app/consumer-tabs/home/hooks/modals/useHomeProductPortionSheet";
import { formatMoney } from "@/src/features/app/ordering/pricing";
import { PortionSelector } from "@/src/features/app/products/components/PortionSelector";
import { useOptionBottomSheet } from "@/src/hooks/modals/useOptionBottomSheet";

type Props = {
  product: QuickAddProduct | null;
  onClose: () => void;
  onAdded: () => void;
};

export const HomeProductPortionSheet = (props: Props) => {
  const portion = useHomeProductPortionSheet(props.product, props.onAdded);
  const sheet = useOptionBottomSheet({
    visible: Boolean(props.product),
    onClose: props.onClose,
  });
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={sheet.mounted}
      transparent
      animationType="none"
      onRequestClose={portion.isAdding ? undefined : sheet.handleClose}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        className="flex-1 justify-end"
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <Animated.View
          className="absolute inset-0 bg-black/40"
          style={{ opacity: sheet.opacity }}
        >
          <Pressable
            className="flex-1"
            accessibilityRole="button"
            accessibilityLabel="Close portion selection"
            disabled={portion.isAdding}
            onPress={sheet.handleClose}
          />
        </Animated.View>
        <Animated.View
          className="max-h-[85%] rounded-t-3xl bg-white"
          accessibilityViewIsModal
          onLayout={sheet.handleLayout}
          style={{
            paddingBottom: Math.max(insets.bottom, 16),
            transform: [{ translateY: sheet.translateY }],
          }}
        >
          <View className="px-4">
            <View
              {...(portion.isAdding ? {} : sheet.panHandlers)}
              collapsable={false}
              className="pt-3 pb-4"
            >
              <View className="h-1 w-10 self-center rounded-full bg-border" />
            </View>
            <View className="flex-row items-center justify-between gap-3 pb-4">
              <Text
                className="flex-1 text-lg font-semibold text-ink"
                numberOfLines={2}
              >
                {props.product?.name}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close portion selection"
                disabled={portion.isAdding}
                onPress={sheet.handleClose}
                className="h-11 w-11 items-center justify-center"
              >
                <X size={24} color={themeColors.muted} />
              </Pressable>
            </View>
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerClassName="gap-4 px-4 pb-2"
          >
            <Text className="font-sans text-sm text-muted">
              Choose the weight to add to your basket.{" "}
              {portion.stockGrams.toLocaleString("en-PH")} g available.
            </Text>
            <PortionSelector
              choice={portion.choice}
              customGrams={portion.customGrams}
              portionPrice={portion.price}
              error={portion.error}
              disabled={portion.isAdding}
              onSelect={portion.selectChoice}
              onChangeGrams={portion.changeGrams}
            />
            {portion.addError ? (
              <Text
                accessibilityRole="alert"
                className="font-sans text-sm text-danger"
              >
                {portion.addError}
              </Text>
            ) : null}
            <Pressable
              accessibilityRole="button"
              disabled={!portion.valid || portion.isAdding}
              onPress={portion.handleAdd}
              className={`min-h-12 flex-row items-center justify-center gap-2 rounded-lg bg-primary-500 px-4 py-3 ${!portion.valid || portion.isAdding ? "opacity-50" : ""}`}
            >
              {portion.isAdding ? (
                <ActivityIndicator color={themeColors.white} />
              ) : null}
              <Text className="font-semibold text-base text-white">
                {portion.isAdding
                  ? "Adding…"
                  : `Add to basket · ${formatMoney(portion.price)}`}
              </Text>
            </Pressable>
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
};
