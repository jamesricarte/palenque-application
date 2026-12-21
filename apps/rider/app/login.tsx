import {
  Image,
  Pressable,
  Text,
  TextInput,
  View,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import useLogin from "@/src/features/auth/useLogin";

export default function LoginScreen() {
  const login = useLogin();

  return (
    <SafeAreaView className="flex-1 bg-white">
      <ScrollView
        contentContainerClassName="gap-5 px-6 py-12"
        keyboardShouldPersistTaps="handled"
      >
        <Text className="text-2xl font-bold text-primary-500">
          Palenque Rider
        </Text>
        <Text className="text-xl font-semibold text-brandBlack-500">
          {login.step === "names"
            ? "Complete your profile"
            : login.step === "otp"
              ? "Verify your number"
              : login.register
                ? "Become a rider"
                : "Welcome back"}
        </Text>
        {login.step === "phone" ? (
          <View className="flex-row items-center gap-3 rounded-lg border border-white-600 px-4">
            <View>
              {login.countries.countries.map((country) => (
                <Pressable
                  key={country.id}
                  onPress={() => login.countries.setCountryId(country.id)}
                  className="flex-row items-center gap-1 py-2"
                >
                  <Image
                    source={{ uri: country.flagUrl }}
                    className="h-4 w-6"
                  />
                  <Text className="font-sans text-brandBlack-500">
                    {country.countryCode} {country.callingCode}
                    {country.id === login.countries.country?.id ? " ✓" : ""}
                  </Text>
                </Pressable>
              ))}
            </View>
            <TextInput
              accessibilityLabel="Mobile number"
              keyboardType="phone-pad"
              value={login.phone}
              onChangeText={login.setPhone}
              placeholder="917 123 4567"
              className="flex-1 py-4 font-sans"
            />
          </View>
        ) : login.step === "otp" ? (
          <TextInput
            accessibilityLabel="Verification code"
            keyboardType="number-pad"
            maxLength={6}
            value={login.otp}
            onChangeText={login.setOtp}
            placeholder="6-digit code"
            className="rounded-lg border border-white-600 p-4 font-sans"
          />
        ) : (
          <>
            <TextInput
              accessibilityLabel="First name"
              value={login.firstName}
              onChangeText={login.setFirstName}
              placeholder="First name"
              className="rounded-lg border border-white-600 p-4 font-sans"
            />
            <TextInput
              accessibilityLabel="Last name"
              value={login.lastName}
              onChangeText={login.setLastName}
              placeholder="Last name"
              className="rounded-lg border border-white-600 p-4 font-sans"
            />
          </>
        )}
        <Pressable
          disabled={login.busy}
          onPress={login.submit}
          className="items-center rounded-lg bg-primary-500 p-4"
        >
          <Text className="font-semibold text-white">
            {login.busy ? "Please wait…" : "Continue"}
          </Text>
        </Pressable>
        {login.step === "otp" && (
          <Pressable
            disabled={login.busy || login.resendSeconds > 0}
            onPress={login.resend}
          >
            <Text className="text-center font-medium text-primary-500">
              {login.resendSeconds
                ? "Resend code in " + login.resendSeconds + "s"
                : "Resend code"}
            </Text>
          </Pressable>
        )}
        {login.step === "otp" && (
          <Pressable onPress={login.changeNumber}>
            <Text className="text-center font-medium text-primary-500">
              Use another number
            </Text>
          </Pressable>
        )}
        {login.countries.countryError ? (
          <Text className="font-sans text-danger">
            {login.countries.countryError}
          </Text>
        ) : null}
        {login.step === "phone" && (
          <Pressable onPress={() => login.setRegister(!login.register)}>
            <Text className="text-center font-medium text-primary-500">
              {login.register
                ? "Already registered? Sign in"
                : "New rider? Register"}
            </Text>
          </Pressable>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
