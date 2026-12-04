import { themeColors } from "@/src/constants/theme";
import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

import { useCreatePassword } from "@/src/features/auth/useCreatePassword";
import { SafeAreaView } from "react-native-safe-area-context";

const CreatePasswordScreen = () => {
  const router = useRouter();

  const [hasTyped, setHasTyped] = useState(false);

  const createPassword = useCreatePassword();

  const RequirementRow = ({ met, label }: { met: boolean; label: string }) => (
    <View className="flex-row items-center mt-2">
      <Ionicons
        name={met ? "checkmark-circle" : "close-circle"}
        size={18}
        color={met ? themeColors.secondary : themeColors.muted}
      />
      <Text
        className={`font-sans ml-2 text-sm ${met ? "text-primary-500" : "text-muted"}`}
      >
        {label}
      </Text>
    </View>
  );

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="flex-1 mx-4 pt-3">
        {/* Top bar */}
        <View className="flex-row items-center justify-between">
          <Pressable
            onPress={() => router.back()}
            className="items-center justify-center w-10 h-10 rounded-full bg-surface"
          >
            <Ionicons name="chevron-back" size={24} color={themeColors.text} />
          </Pressable>

          <Text className="font-sans text-base text-black">Step 2 of 3</Text>
        </View>

        {/* Content */}
        <View className="mt-10">
          <Text className="text-[26px] font-bold text-ink">
            Create your password
          </Text>
          <Text className="font-sans mt-2 text-base leading-6 text-muted">
            Enter your password.
          </Text>

          {/* Password */}
          <View className="relative mt-8">
            <TextInput
              value={createPassword.password}
              onChangeText={(value) => {
                if (createPassword.error) createPassword.setError("");
                if (!hasTyped) setHasTyped(true);
                createPassword.setPassword(value);
              }}
              placeholder="Password"
              placeholderTextColor={themeColors.muted}
              secureTextEntry={!createPassword.showPassword}
              className={`font-sans w-full text-base text-ink border  rounded-lg p-4 pr-12 ${
                createPassword.error ? "border-red-500" : "border-border"
              }`}
            />

            <Pressable
              onPress={createPassword.toggleShowPassword}
              className="absolute -translate-y-1/2 right-4 top-1/2"
              hitSlop={10}
            >
              <Ionicons
                name={createPassword.showPassword ? "eye-off" : "eye"}
                size={22}
                color={themeColors.muted}
              />
            </Pressable>
          </View>

          {/* Confirm Password */}
          <View className="relative mt-4">
            <TextInput
              value={createPassword.confirmPassword}
              onChangeText={(value) => {
                if (createPassword.error) createPassword.setError("");
                if (!hasTyped) setHasTyped(true);
                createPassword.setConfirmPassword(value);
              }}
              placeholder="Confirm Password"
              placeholderTextColor={themeColors.muted}
              secureTextEntry={!createPassword.showConfirmPassword}
              className={`font-sans w-full text-base text-ink border  rounded-lg p-4 pr-12 ${
                createPassword.error ? "border-red-500" : "border-border"
              }`}
            />

            <Pressable
              onPress={createPassword.toggleShowConfirmPassword}
              className="absolute -translate-y-1/2 right-4 top-1/2"
              hitSlop={10}
            >
              <Ionicons
                name={createPassword.showConfirmPassword ? "eye-off" : "eye"}
                size={22}
                color={themeColors.muted}
              />
            </Pressable>
          </View>

          {hasTyped ? (
            <View className="mt-4">
              <Text className="font-sans text-sm text-muted">
                Password must have:
              </Text>

              <RequirementRow
                met={createPassword.requirements.minLength}
                label="At least 6 characters"
              />
              <RequirementRow
                met={createPassword.requirements.passwordsMatch}
                label="Passwords match"
              />
            </View>
          ) : null}

          {createPassword.error ? (
            <Text className="font-sans mt-4 text-red-500">
              {createPassword.error}
            </Text>
          ) : null}

          {/* Confirm button */}
          <Pressable
            className={`mt-8 py-4 rounded-lg ${
              !createPassword.loading ? "bg-primary-500" : "bg-brandBlack-200"
            }`}
            onPress={createPassword.handleConfirm}
            disabled={createPassword.loading}
          >
            {!createPassword.loading ? (
              <Text className="text-base font-semibold text-center text-white">
                Confirm
              </Text>
            ) : (
              <ActivityIndicator size="small" color={themeColors.white} />
            )}
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
};

export default CreatePasswordScreen;
