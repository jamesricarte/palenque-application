import { Redirect } from "expo-router";
import { CircleCheck } from "lucide-react-native";
import { Text, TextInput, View } from "react-native";
import { themeColors } from "@palenque/design-tokens";

import { AuthAction } from "@/src/features/auth/components/AuthAction";
import { AuthError } from "@/src/features/auth/components/AuthError";
import { AuthHeading } from "@/src/features/auth/components/AuthHeading";
import { AuthScreenLoading } from "@/src/features/auth/components/AuthScreenLoading";
import { AuthStepLayout } from "@/src/features/auth/components/AuthStepLayout";
import useCompleteProfile from "@/src/features/auth/useCompleteProfile";
import useAuth from "@/src/hooks/useAuth";

const inputClass =
  "min-h-14 w-full rounded-lg border border-border p-4 font-sans text-base text-ink focus:border-primary-500";

export default function CompleteProfileScreen() {
  const auth = useAuth();
  const form = useCompleteProfile();

  if (auth.loading) return <AuthScreenLoading />;
  if (!auth.session || auth.enrolled || auth.profileError)
    return <Redirect href="/" />;
  if (auth.isAdmin || auth.hasRiderRole)
    return <Redirect href="/permission-error" />;

  return (
    <AuthStepLayout
      step={2}
      footer={
        <AuthAction
          label="Save & Continue"
          onPress={form.submit}
          disabled={!form.canSubmit}
          loading={form.loading}
        />
      }
    >
      <AuthHeading
        title="Complete your rider profile"
        subtitle="Tell us who will be delivering orders."
      />

      <View className="mt-8 gap-4">
        <TextInput
          accessibilityLabel="First name"
          placeholder="First Name"
          placeholderTextColor={themeColors.muted}
          autoCapitalize="words"
          autoComplete="given-name"
          editable={!form.loading}
          maxLength={100}
          className={inputClass}
          value={form.firstName}
          onChangeText={form.setFirstName}
        />
        <TextInput
          accessibilityLabel="Last name"
          placeholder="Last Name"
          placeholderTextColor={themeColors.muted}
          autoCapitalize="words"
          autoComplete="family-name"
          editable={!form.loading}
          maxLength={100}
          className={inputClass}
          value={form.lastName}
          onChangeText={form.setLastName}
        />
        {auth.session.user.phone_confirmed_at && auth.rider.phoneNumber ? (
          <View className="gap-2">
            <TextInput
              accessibilityLabel="Mobile number"
              editable={false}
              className={`${inputClass} bg-surface`}
              value={`+${auth.rider.phoneNumber.replace(/^\+/, "")}`}
            />
            <View className="flex-row items-center gap-2 px-4 py-2">
              <CircleCheck
                accessible={false}
                size={20}
                color={themeColors.secondary}
              />
              <Text className="font-medium text-base text-success">
                Mobile Number Verified
              </Text>
            </View>
          </View>
        ) : null}
        <AuthError message={form.error} />
      </View>
    </AuthStepLayout>
  );
}
