import { useState } from "react";
import { Text, TextInput, View } from "react-native";

const digitPositions = [0, 1, 2, 3, 4, 5];

type OtpInputProps = {
  value: string;
  onChangeText: (value: string) => void;
  onSubmit: () => void;
  disabled?: boolean;
  invalid?: boolean;
};

export function OtpInput({
  value,
  onChangeText,
  onSubmit,
  disabled = false,
  invalid = false,
}: OtpInputProps) {
  const [focused, setFocused] = useState(false);

  return (
    <View className="relative">
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        pointerEvents="none"
        className="flex-row gap-2"
      >
        {digitPositions.map((position) => (
          <View
            key={position}
            className={`h-14 flex-1 items-center justify-center rounded-lg border ${
              invalid
                ? "border-danger"
                : focused &&
                    position ===
                      Math.min(value.length, digitPositions.length - 1)
                  ? "border-primary-500"
                  : "border-border"
            }`}
          >
            <Text className="font-sans text-xl text-ink">
              {value[position]}
            </Text>
          </View>
        ))}
      </View>

      <TextInput
        accessibilityLabel="6-digit verification code"
        autoComplete="one-time-code"
        caretHidden
        className="absolute inset-0 text-transparent"
        editable={!disabled}
        keyboardType="number-pad"
        onBlur={() => setFocused(false)}
        onChangeText={(input) =>
          onChangeText(input.replace(/\D/g, "").slice(0, 6))
        }
        onFocus={() => setFocused(true)}
        onSubmitEditing={onSubmit}
        returnKeyType="done"
        value={value}
      />
    </View>
  );
}
