import type { ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";

type AuthStepLayoutProps = {
  children: ReactNode;
  footer?: ReactNode;
  step?: 1 | 2 | 3;
  totalSteps?: 2 | 3;
};

export function AuthStepLayout({
  children,
  footer,
  step,
  totalSteps = 2,
}: AuthStepLayoutProps) {
  return (
    <SafeAreaView className="flex-1 bg-white">
      <StatusBar style="dark" />

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1"
      >
        <ScrollView
          className="flex-1"
          contentContainerClassName="grow"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View className="mx-auto w-full max-w-[480px] flex-1 justify-between px-4 pb-9 pt-3">
            <View>
              <View className="h-10 items-end justify-center">
                {step ? (
                  <Text className="font-sans text-base text-muted">
                    Step {step} of {totalSteps}
                  </Text>
                ) : null}
              </View>

              <View className="mt-10">{children}</View>
            </View>

            {footer ? <View className="mt-8">{footer}</View> : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
