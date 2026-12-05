import { Redirect } from "expo-router";
import { TextInput, View } from "react-native";
import { themeColors } from "@/src/constants/theme";
import { AuthAction } from "@/src/features/auth/components/AuthAction";
import { AuthError } from "@/src/features/auth/components/AuthError";
import { AuthHeading } from "@/src/features/auth/components/AuthHeading";
import { AuthScreenLoading } from "@/src/features/auth/components/AuthScreenLoading";
import { AuthStepLayout } from "@/src/features/auth/components/AuthStepLayout";
import { useCompleteProfile } from "@/src/features/auth/useCompleteProfile";

const inputClass =
  "min-h-14 w-full rounded-lg border border-border p-4 font-sans text-base text-ink focus:border-primary-500";

export default function CompleteProfileScreen() {
  const completeProfile = useCompleteProfile();
  const canEdit = !completeProfile.loading && !completeProfile.profileSaved;

  if (completeProfile.isLoadingProfile) return <AuthScreenLoading />;
  if (!completeProfile.canAccess) return <Redirect href="/" />;

  return (
    <AuthStepLayout
      step={2}
      footer={
        <AuthAction
          label={completeProfile.profileSaved ? "Try again" : "Save & Continue"}
          onPress={completeProfile.handleSave}
          disabled={!completeProfile.isComplete}
          loading={completeProfile.loading}
        />
      }
    >
      <AuthHeading
        title="Complete your profile"
        subtitle="Tell us a bit about yourself."
      />

      <View className="mt-8 gap-4">
        <TextInput
          accessibilityLabel="First name"
          placeholder="First Name"
          placeholderTextColor={themeColors.muted}
          autoCapitalize="words"
          autoComplete="given-name"
          editable={canEdit}
          className={inputClass}
          value={completeProfile.firstName}
          onChangeText={completeProfile.setFirstName}
        />
        <TextInput
          accessibilityLabel="Last name"
          placeholder="Last Name"
          placeholderTextColor={themeColors.muted}
          autoCapitalize="words"
          autoComplete="family-name"
          editable={canEdit}
          className={inputClass}
          value={completeProfile.lastName}
          onChangeText={completeProfile.setLastName}
        />
        <TextInput
          accessibilityLabel="Email address, optional"
          placeholder="Email Address (Optional)"
          placeholderTextColor={themeColors.muted}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          editable={canEdit}
          className={inputClass}
          value={completeProfile.email}
          onChangeText={completeProfile.setEmail}
        />
        <AuthError message={completeProfile.error} />
      </View>
    </AuthStepLayout>
  );
}
