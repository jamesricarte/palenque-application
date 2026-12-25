import type { ReactNode } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";

const riderAuthBackground = require("@/src/assets/images/rider-auth.jpg");

type AuthEntryLayoutProps = {
  children: ReactNode;
  footer: ReactNode;
};

export function AuthEntryLayout({ children, footer }: AuthEntryLayoutProps) {
  return (
    <SafeAreaView
      edges={["left", "right", "bottom"]}
      className="flex-1 bg-white"
    >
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
          <View className="mx-auto w-full max-w-[480px] flex-1">
            <Image
              accessible={false}
              source={riderAuthBackground}
              className="h-[220px] w-full"
              resizeMode="cover"
            />

            <View className="-mt-[35px] flex-1 justify-between rounded-t-[32px] bg-white px-6 pb-10 pt-8">
              <View>{children}</View>
              <View className="mt-8 items-center">{footer}</View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
