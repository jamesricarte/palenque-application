import DateTimePicker from "@react-native-community/datetimepicker";
import { Ionicons } from "@expo/vector-icons";
import { CalendarDays, ChevronDown, SquareArrowOutUpRight } from "lucide-react-native";
import { useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import { themeColors } from "@/src/constants/theme";
import {
  pickupWindows,
  type PickupWindow,
} from "@/src/features/app/checkout/pickupWindows";

type CheckoutPickupProps = {
  date: Date;
  onDateChange: (date: Date) => void;
  window: PickupWindow;
  onWindowChange: (window: PickupWindow) => void;
  disabled: boolean;
};

export const CheckoutPickup = (props: CheckoutPickupProps) => {
  const [showPicker, setShowPicker] = useState(false);

  return (
    <View className="gap-3">
      <Pressable
        accessibilityRole="button"
        className="flex-row items-center gap-3 rounded-lg border border-border bg-white p-4"
        onPress={() =>
          Alert.alert(
            "View pickup location",
            "This feature will be available soon.",
          )
        }
      >
        <Ionicons name="location" size={20} color={themeColors.primary} />
        <View className="flex-1 gap-0.5">
          <Text className="text-base font-medium text-ink">
            View Pickup Location
          </Text>
          <Text className="font-sans text-sm leading-6 text-muted">
            View stall address and stall photo
          </Text>
        </View>
        <SquareArrowOutUpRight size={20} color={themeColors.primary} />
      </Pressable>
      <View className="gap-4 rounded-lg border border-border bg-white p-4">
        <View className="gap-2">
          <Text className="text-base font-medium text-ink">Pickup Date</Text>
          <Pressable
            accessibilityRole="button"
            disabled={props.disabled}
            className="min-h-12 flex-row items-center gap-3 rounded-md border border-border px-3"
            onPress={() => setShowPicker(true)}
          >
            <CalendarDays size={19} color={themeColors.muted} />
            <Text className="flex-1 text-base text-muted">
              {props.date.toLocaleDateString("en-PH", {
                month: "long",
                day: "numeric",
                year: "numeric",
              })}
            </Text>
            <ChevronDown size={18} color={themeColors.muted} />
          </Pressable>
          {showPicker ? (
            <View className="rounded-lg bg-white p-2">
              <DateTimePicker
                value={props.date}
                mode="date"
                display={Platform.OS === "ios" ? "inline" : "default"}
                minimumDate={new Date(new Date().setHours(0, 0, 0, 0))}
                onChange={(event, selectedDate) => {
                  if (Platform.OS !== "ios") setShowPicker(false);
                  if (event.type !== "dismissed" && selectedDate)
                    props.onDateChange(selectedDate);
                }}
              />
              {Platform.OS === "ios" ? (
                <Pressable
                  className="min-h-11 items-center justify-center"
                  onPress={() => setShowPicker(false)}
                >
                  <Text className="font-semibold text-primary-500">Done</Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}
        </View>
        <View className="gap-2">
          <Text className="text-base font-medium text-ink">Pickup Time</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerClassName="gap-2"
          >
            {pickupWindows.map((window) => (
              <Pressable
                key={window.value}
                accessibilityRole="radio"
                accessibilityState={{
                  checked: props.window === window.value,
                  disabled: props.disabled,
                }}
                disabled={props.disabled}
                onPress={() => props.onWindowChange(window.value)}
                className={`min-h-11 justify-center rounded-full border px-4 ${props.window === window.value ? "border-primary-500 bg-primary-50" : "border-border"}`}
              >
                <Text
                  className={`text-sm font-medium ${props.window === window.value ? "text-primary-500" : "text-ink"}`}
                >
                  {window.label}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      </View>
    </View>
  );
};
