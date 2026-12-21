import { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { useState } from "react";
import { Platform } from "react-native";

export function useVendorOrderConfirmation() {
  const [pickedUpAt, setPickedUpAt] = useState(() => new Date());
  const [pickerMode, setPickerMode] = useState<"date" | "time" | null>(null);

  const changePart = (part: "date" | "time", selection: Date) => {
    setPickedUpAt((previous) => {
      const result = new Date(previous);

      if (part === "date") {
        result.setFullYear(selection.getFullYear(), selection.getMonth(), selection.getDate());
      } else {
        result.setHours(selection.getHours(), selection.getMinutes(), 0, 0);
      }

      return result;
    });
  };

  const openPicker = (mode: "date" | "time") => {
    if (Platform.OS !== "android") {
      setPickerMode(mode);
      return;
    }

    DateTimePickerAndroid.open({
      mode,
      value: pickedUpAt,
      ...(mode === "date" ? { maximumDate: new Date() } : {}),
      onValueChange: (_event, selected) => changePart(mode, selected),
    });
  };

  return {
    pickedUpAt,
    pickerMode,
    changePart,
    openPicker,
    closePicker: () => setPickerMode(null),
    resetToNow: () => setPickedUpAt(new Date()),
  };
}
