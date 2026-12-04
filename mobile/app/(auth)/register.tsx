import { SafeAreaView } from "react-native-safe-area-context";
import {
  View,
  Text,
  TextInput,
  Image,
  Pressable,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import { Link } from "expo-router";
import AuthBackground from "@/src/assets/authBackground.png";
import PhilippineFlag from "@/src/assets/philippineFlag.png";
import IconGoogle from "@/src/assets/iconGoogle.png";
import IconFacebook from "@/src/assets/iconFacebook.png";

import { useRegister } from "@/src/features/auth/useRegister";
import { StatusBar } from "expo-status-bar";
import { themeColors } from "@/src/constants/theme";

const RegisterScreen = () => {
  const register = useRegister();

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
                  Create your account
                </Text>

                <Text className="font-sans text-base leading-6 text-muted">
                  Be part of something fresh.
                </Text>
              </View>

              {/* Phone Input */}
              <View className="mb-6">
                <View className="flex-row gap-2">
                  <View className="flex-row items-center justify-center gap-1 px-3 py-2 rounded-lg bg-surface">
                    <Image
                      source={PhilippineFlag}
                      className="w-5 h-5"
                      resizeMode="contain"
                    />
                    <Text className="text-ink text-lg font-semibold">
                      {register.countryCallingCode}
                    </Text>
                  </View>

                  <TextInput
                    placeholder="Mobile Number"
                    placeholderTextColor={themeColors.muted}
                    keyboardType="phone-pad"
                    className={`font-sans flex-1 p-4 text-base text-ink border rounded-lg ${register.error ? "border-red-500" : "border-border"}`}
                    value={register.phone}
                    onChangeText={(value) => register.setPhone(value)}
                  />
                </View>
              </View>

              {register.error && (
                <Text className="font-sans mb-6 text-red-500">
                  {register.error}
                </Text>
              )}

              {/* Register Button */}
              <Pressable
                className={`py-4 rounded-lg ${!register.loading ? "bg-primary-500" : "bg-brandBlack-200"} `}
                onPress={register.signUpWithPhone}
              >
                {!register.loading ? (
                  <Text className="text-base font-semibold text-center text-white">
                    Continue
                  </Text>
                ) : (
                  <ActivityIndicator size="small" color={themeColors.white} />
                )}
              </Pressable>

              {/* Divider */}
              <View className="flex-row items-center my-6">
                <View className="flex-1 h-[1px] bg-border" />
                <Text className="font-sans mx-4 text-muted">
                  Or register with
                </Text>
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
                Already have an account?
              </Text>
              <Link
                href="/(auth)/login"
                replace
                className="text-base font-semibold text-primary-500"
              >
                Login
              </Link>
            </View>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
};

export default RegisterScreen;
