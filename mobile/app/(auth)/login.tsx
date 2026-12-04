import { SafeAreaView } from "react-native-safe-area-context";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  Pressable,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import React, { useState } from "react";
import { Link } from "expo-router";
import AuthBackground from "@/src/assets/authBackground.png";
import PhilippineFlag from "@/src/assets/philippineFlag.png";
import IconGoogle from "@/src/assets/iconGoogle.png";
import IconFacebook from "@/src/assets/iconFacebook.png";
import { Ionicons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import { themeColors } from "@/src/constants/theme";

import { useLogin } from "@/src/features/auth/useLogin";

const LoginScreen = () => {
  const countryCallingCode = "+63";
  const [passwordVisible, setPasswordVisible] = useState(false);

  const login = useLogin();

  return (
    <SafeAreaView edges={["bottom"]} className="flex-1 bg-white">
      <StatusBar style="light" />

      {/* Top Section */}
      <View className="h-[30%]">
        <Image
          source={AuthBackground}
          className="w-full h-full"
          resizeMode="cover"
        />
      </View>

      {/* Bottom Section */}
      <View className="absolute top-[20%] left-0 right-0 bottom-0 bg-white rounded-t-[30px]">
        <ScrollView
          className="flex-1"
          contentContainerClassName="px-6 pt-8 pb-6 grow"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* This wrapper pushes footer to bottom */}
          <View className="justify-between flex-1">
            {/* ===== MAIN CONTENT ===== */}
            <View>
              {/* Header */}
              <View className="mb-8">
                <Text className="text-[26px] font-bold text-ink">
                  Login your account
                </Text>

                <Text className="font-sans text-base leading-6 text-muted">
                  Your market access starts here.
                </Text>
              </View>

              {/* Login Fields */}
              <View className="mb-2">
                <View className="gap-4">
                  {/* Mobile Number */}
                  <TextInput
                    placeholder="Mobile Number"
                    placeholderTextColor={themeColors.muted}
                    keyboardType="phone-pad"
                    value={login.phone}
                    onChangeText={login.setPhone}
                    className="font-sans w-full p-4 text-base text-ink border rounded-lg border-border"
                  />

                  {/* Password Field */}
                  <View className="relative">
                    <TextInput
                      placeholder="Password"
                      placeholderTextColor={themeColors.muted}
                      secureTextEntry={!passwordVisible}
                      value={login.password}
                      onChangeText={login.setPassword}
                      className="font-sans w-full p-4 pr-12 text-base text-ink border rounded-lg border-border"
                    />

                    {/* Eye Icon */}
                    <Pressable
                      onPress={() => setPasswordVisible(!passwordVisible)}
                      className="absolute -translate-y-1/2 right-4 top-1/2"
                    >
                      <Ionicons
                        name={passwordVisible ? "eye-off" : "eye"}
                        size={22}
                        color={themeColors.muted}
                      />
                    </Pressable>
                  </View>
                </View>

                {login.error ? (
                  <Text className="font-sans mt-4 text-red-500">
                    {login.error}
                  </Text>
                ) : null}
              </View>

              <View className="flex-row justify-end mb-6">
                <Text className="font-sans text-base leading-6 text-muted">
                  Forgot Password?
                </Text>
              </View>

              {/* Register Button */}
              <Pressable
                className={`py-4 rounded-lg ${
                  !login.loading ? "bg-primary-500" : "bg-brandBlack-200"
                }`}
                onPress={login.signInWithPassword}
                disabled={login.loading}
              >
                {!login.loading ? (
                  <Text className="text-base font-semibold text-center text-white">
                    Login
                  </Text>
                ) : (
                  <ActivityIndicator size="small" color={themeColors.white} />
                )}
              </Pressable>

              {/* Divider */}
              <View className="flex-row items-center my-6">
                <View className="flex-1 h-[1px] bg-border" />
                <Text className="font-sans mx-4 text-muted">Or login with</Text>
                <View className="flex-1 h-[1px] bg-border" />
              </View>

              {/* Social Signup */}
              <View className="gap-4">
                <Pressable className="relative items-center justify-center py-4 border rounded-lg border-border">
                  <Image
                    source={IconGoogle}
                    className="absolute w-5 h-5 left-4"
                    resizeMode="contain"
                  />
                  <Text className="text-ink text-base font-semibold text-center">
                    Continue with Google
                  </Text>
                </Pressable>

                <Pressable className="relative items-center justify-center py-4 border rounded-lg border-border">
                  <Image
                    source={IconFacebook}
                    className="absolute w-5 h-5 left-4"
                    resizeMode="contain"
                  />
                  <Text className="text-ink text-base font-semibold text-center">
                    Continue with Facebook
                  </Text>
                </Pressable>
              </View>
            </View>

            {/* ===== FOOTER (FLOATING AT BOTTOM) ===== */}
            <View className="flex-row items-center justify-center pt-8 pb-4">
              <Text className="font-sans mr-1 text-base text-muted">
                Don’t have an account?
              </Text>
              <Link
                href="/(auth)/register"
                replace
                className="text-base font-semibold text-primary-500"
              >
                Register
              </Link>
            </View>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
};

export default LoginScreen;
