import { Ionicons } from "@expo/vector-icons";
import { Redirect } from "expo-router";
import { Pressable, Text, TextInput, View } from "react-native";
import { themeColors } from "@/src/constants/theme";
import { AuthAction } from "@/src/features/auth/components/AuthAction";
import { AuthError } from "@/src/features/auth/components/AuthError";
import { AuthHeading } from "@/src/features/auth/components/AuthHeading";
import { AuthPhoneField } from "@/src/features/auth/components/AuthPhoneField";
import { AuthScreenLoading } from "@/src/features/auth/components/AuthScreenLoading";
import { AuthStepLayout } from "@/src/features/auth/components/AuthStepLayout";
import { useCompleteProfile } from "@/src/features/auth/useCompleteProfile";

const inputClass =
  "min-h-14 w-full rounded-lg border border-border p-4 font-sans text-base text-ink focus:border-primary-500";

export default function CompleteProfileScreen() {
  const completeProfile = useCompleteProfile();
  const canEdit = !completeProfile.loading && !completeProfile.profileSaved;
  const phoneVerification = completeProfile.phoneVerification;
  const needsPhoneVerification = completeProfile.socialStep === 1;

  if (completeProfile.isLoadingProfile) return <AuthScreenLoading />;
  if (!completeProfile.canAccess) return <Redirect href="/" />;

  return (
    <AuthStepLayout
      step={completeProfile.socialStep ?? 2}
      totalSteps={completeProfile.isSocial ? 3 : 2}
      footer={
        <View className="gap-4">
          {completeProfile.isSocial ? (
            <AuthAction
              label="Verify Mobile Number"
              onPress={phoneVerification.handleSubmit}
              disabled={!needsPhoneVerification || !phoneVerification.canSubmit}
              loading={phoneVerification.loading}
              mutedWhenDisabled={!needsPhoneVerification}
            />
          ) : null}
          <AuthAction
            label={
              completeProfile.profileSaved ? "Try again" : "Save & Continue"
            }
            onPress={completeProfile.handleSave}
            disabled={needsPhoneVerification || !completeProfile.isComplete}
            loading={completeProfile.loading}
            mutedWhenDisabled={needsPhoneVerification}
          />
          {needsPhoneVerification ? (
            <Pressable
              accessibilityRole="button"
              onPress={completeProfile.handleCancelSocial}
              disabled={completeProfile.loading || phoneVerification.loading}
              className="min-h-14 items-center justify-center disabled:opacity-60"
            >
              <Text className="text-center font-semibold text-base text-muted">
                Cancel sign-in
              </Text>
            </Pressable>
          ) : null}
        </View>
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
          accessibilityLabel={
            completeProfile.emailLocked
              ? "Email address"
              : "Email address, optional"
          }
          placeholder={
            completeProfile.isSocial
              ? "Email Address"
              : "Email Address (Optional)"
          }
          placeholderTextColor={themeColors.muted}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          editable={canEdit && !completeProfile.emailLocked}
          className={`${inputClass}${completeProfile.emailLocked ? " bg-surface" : ""}`}
          value={completeProfile.email}
          onChangeText={completeProfile.setEmail}
        />
        {needsPhoneVerification ? (
          <>
            <AuthPhoneField
              value={phoneVerification.phone}
              onChangeText={phoneVerification.setPhone}
              onSubmit={phoneVerification.handleSubmit}
              country={phoneVerification.country}
              countries={phoneVerification.countries}
              onSelectCountry={phoneVerification.setCountryId}
              loadingCountries={phoneVerification.isLoadingCountries}
              countryError={phoneVerification.countryError}
              onRetryCountries={phoneVerification.retryCountries}
              disabled={phoneVerification.loading}
            />
            <AuthError message={phoneVerification.error} />
          </>
        ) : null}
        {completeProfile.isSocial && !needsPhoneVerification ? (
          <View className="gap-2">
            <TextInput
              accessibilityLabel="Mobile number"
              editable={false}
              className={`${inputClass} bg-surface`}
              value={completeProfile.verifiedPhone ?? ""}
            />
            <View className="flex-row items-center gap-2 px-4 py-2">
              <Ionicons
                accessible={false}
                name="checkmark-circle"
                size={20}
                color={themeColors.secondary}
              />
              <Text className="font-medium text-base text-success">
                Mobile Number Verified
              </Text>
            </View>
          </View>
        ) : null}
        <AuthError message={completeProfile.error} />
      </View>
    </AuthStepLayout>
  );
}
