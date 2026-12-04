import React from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { useVerifyNumber } from "@/src/features/auth/useVerifyNumber";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { themeColors } from "@/src/constants/theme";

const VerifyNumberScreen = () => {
  const verifyNumber = useVerifyNumber();

  return (
    <SafeAreaView className="flex-1 bg-white">
      <StatusBar style="dark" />

      <View className="flex-1 mx-4 pt-3">
        {/* Top bar */}
        <View className="flex-row items-center justify-between">
          <Pressable
            onPress={() => verifyNumber.router.back()}
            className="items-center justify-center w-10 h-10 rounded-full bg-surface"
          >
            <Ionicons name="chevron-back" size={24} color={themeColors.text} />
          </Pressable>

          <Text className="font-sans text-base text-black">Step 1 of 3</Text>
        </View>

        {/* Content */}
        <View className="mt-10">
          <Text className="text-[26px] font-bold text-ink">
            Verify your number
          </Text>
          <Text className="font-sans mt-2 text-base leading-6 text-muted">
            Enter the 6-digit code sent to your mobile.
          </Text>

          <Text className="font-sans mt-8 text-base text-muted">
            Code sent to{" "}
            <Text className="font-semibold text-black">
              {verifyNumber.countryCallingCode}{" "}
              {verifyNumber.phone?.replace("+63", "")}
            </Text>
          </Text>

          {/* OTP boxes */}
          <View className="flex-row justify-between mt-5">
            {verifyNumber.digits.map((digit, index) => (
              <TextInput
                key={index}
                ref={(ref) => {
                  verifyNumber.inputRefs.current[index] = ref;
                }}
                value={digit}
                onChangeText={(value) =>
                  verifyNumber.handleChange(index, value)
                }
                onKeyPress={(event) =>
                  verifyNumber.handleKeyPress(index, event)
                }
                keyboardType="number-pad"
                maxLength={1}
                className={`text-ink font-sans w-[14%] h-14 text-xl text-center border rounded-lg ${
                  verifyNumber.error ? "border-red-500" : "border-border"
                }`}
                returnKeyType="done"
              />
            ))}
          </View>

          {verifyNumber.error ? (
            <Text className="font-sans mt-4 text-red-500">
              {verifyNumber.error}
            </Text>
          ) : null}

          {/* Verify button */}
          <Pressable
            className={`mt-8 py-4 rounded-lg ${
              !verifyNumber.loading ? "bg-primary-500" : "bg-brandBlack-200"
            }`}
            onPress={verifyNumber.handleVerify}
            disabled={verifyNumber.loading}
          >
            {!verifyNumber.loading ? (
              <Text className="text-base font-semibold text-center text-white">
                Verify Code
              </Text>
            ) : (
              <ActivityIndicator size="small" color={themeColors.white} />
            )}
          </Pressable>

          {/* Resend */}

          <Pressable
            onPress={verifyNumber.handleResend}
            disabled={verifyNumber.loading || verifyNumber.resendTimeout > 0}
            className="items-center mt-5"
          >
            <Text className="font-sans text-lg text-muted">
              {verifyNumber.resendTimeout > 0
                ? `Resend in ${verifyNumber.resendTimeout} secs`
                : "Resend Verification Code"}
            </Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
};

export default VerifyNumberScreen;
