import DateTimePicker from "@react-native-community/datetimepicker";
import { ActivityIndicator, Modal, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { CalendarDays, Clock3 } from "lucide-react-native";

import { themeColors } from "@/src/constants/theme";
import { useVendorOrderConfirmation } from "@/src/features/app/vendor-screens/orders/hooks/modals/useVendorOrderConfirmation";
import type { VendorOrderAction } from "@/src/features/app/vendor-screens/orders/useVendorOrders";

const confirmationCopy = {
  confirmed: ["Accept order?", "Confirm that you can fulfill this order.", "Accept"],
  cancelled: ["Decline order?", "This will cancel the order for the customer.", "Decline"],
  preparing: ["Start preparing?", "The order will be marked as preparing.", "Start preparing"],
  ready: ["Mark order ready?", "Confirm that the order is ready for pickup.", "Mark ready"],
  paid: ["Confirm payment?", "Confirm that you received the customer's cash payment.", "Mark paid"],
  completed: ["Complete pickup?", "Select when the customer collected the order.", "Complete pickup"],
} as const;

type Props = {
  action: VendorOrderAction;
  alreadyPaid: boolean;
  busy: boolean;
  error: string;
  animationType?: "none" | "fade";
  onClose: () => void;
  onConfirm: (pickedUpAt?: Date) => void;
};

const dateParts = ["date", "time"] as const;

export default function VendorOrderConfirmationModal(props: Props) {
  const form = useVendorOrderConfirmation();
  const [title, description, button] = confirmationCopy[props.action];
  const completing = props.action === "completed";

  return (
    <Modal
      visible
      transparent
      animationType={props.animationType ?? "fade"}
      onRequestClose={props.busy ? undefined : props.onClose}
    >
      <View className="flex-1 items-center justify-center bg-black/50 px-5">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss order confirmation"
          className="absolute inset-0"
          disabled={props.busy}
          onPress={props.onClose}
        />
        <View accessibilityViewIsModal className="max-h-[90%] w-full max-w-md rounded-lg bg-white">
          <ScrollView contentContainerClassName="gap-4 p-5" keyboardShouldPersistTaps="handled">
            <Text className="text-xl font-bold text-ink">{title}</Text>
            <Text className="font-sans text-base leading-6 text-muted">
              {description}
              {completing && !props.alreadyPaid ? " Completing pickup also records the cash payment." : ""}
            </Text>
            {completing && (
              <View className="gap-2">
                {dateParts.map((part) => {
                  const date = part === "date";
                  const label = date ? "Pickup date" : "Pickup time";
                  const Icon = date ? CalendarDays : Clock3;

                  return (
                    <View key={part} className="gap-1">
                      <Text className="font-medium text-ink">{label}</Text>
                      {Platform.OS === "web" ? (
                        <WebDateInput part={part} value={form.pickedUpAt} onChange={form.changePart} disabled={props.busy} />
                      ) : (
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={label}
                          disabled={props.busy}
                          onPress={() => form.openPicker(part)}
                          className="min-h-12 flex-row items-center gap-3 rounded-lg border border-border px-3"
                        >
                          <Icon size={19} color={themeColors.muted} />
                          <Text className="font-sans text-base text-ink">
                            {date
                              ? form.pickedUpAt.toLocaleDateString("en-PH", { dateStyle: "medium" })
                              : form.pickedUpAt.toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit", hour12: true })}
                          </Text>
                        </Pressable>
                      )}
                    </View>
                  );
                })}
                {Platform.OS === "ios" && form.pickerMode && (
                  <View className="rounded-lg border border-border">
                    <DateTimePicker
                      value={form.pickedUpAt}
                      mode={form.pickerMode}
                      display="spinner"
                      maximumDate={form.pickerMode === "date" ? new Date() : undefined}
                      onValueChange={(_event, selected) => {
                        if (form.pickerMode) form.changePart(form.pickerMode, selected);
                      }}
                    />
                    <Pressable onPress={form.closePicker} className="items-center p-3">
                      <Text className="font-semibold text-primary-500">Done</Text>
                    </Pressable>
                  </View>
                )}
                <Pressable accessibilityRole="button" disabled={props.busy} onPress={form.resetToNow} className="items-start py-2">
                  <Text className="font-semibold text-primary-500">Use current date and time</Text>
                </Pressable>
              </View>
            )}
            {props.error ? <Text accessibilityRole="alert" className="font-sans text-sm text-danger">{props.error}</Text> : null}
            <View className="flex-row gap-3">
              <Pressable
                accessibilityRole="button"
                className="min-h-14 flex-1 items-center justify-center rounded-lg border border-border px-3"
                disabled={props.busy}
                onPress={props.onClose}
              >
                <Text className="text-base font-semibold text-ink">Cancel</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                className={`min-h-14 flex-1 items-center justify-center rounded-lg px-3 ${props.action === "cancelled" ? "bg-danger" : "bg-primary-500"}`}
                disabled={props.busy}
                onPress={() => props.onConfirm(completing ? form.pickedUpAt : undefined)}
              >
                {props.busy ? <ActivityIndicator color={themeColors.white} /> : (
                  <Text className="text-center text-base font-semibold text-white">{button}</Text>
                )}
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function WebDateInput({ part, value, onChange, disabled }: {
  part: typeof dateParts[number];
  value: Date;
  onChange: (part: typeof dateParts[number], selection: Date) => void;
  disabled: boolean;
}) {
  const localTime = new Date(value.getTime() - value.getTimezoneOffset() * 60_000).toISOString();
  const date = localTime.slice(0, 10);
  const time = localTime.slice(11, 16);

  return (
    <input
      type={part}
      aria-label={part === "date" ? "Pickup date" : "Pickup time"}
      disabled={disabled}
      value={part === "date" ? date : time}
      onChange={(event) => {
        const input = event.currentTarget.value;

        if (!input) return;

        const selected = new Date(part === "date" ? `${input}T${time}` : `${date}T${input}`);

        if (Number.isFinite(selected.getTime())) onChange(part, selected);
      }}
      className="min-h-12 rounded-lg border border-border px-3 text-base text-ink"
    />
  );
}
