import { View } from "react-native";
import { AuthAction } from "@/src/features/auth/components/AuthAction";
import { AuthEntryFooter } from "@/src/features/auth/components/AuthEntryFooter";
import { AuthEntryLayout } from "@/src/features/auth/components/AuthEntryLayout";
import { AuthError } from "@/src/features/auth/components/AuthError";
import { AuthHeading } from "@/src/features/auth/components/AuthHeading";
import { AuthPhoneField } from "@/src/features/auth/components/AuthPhoneField";
import { SocialAuthOptions } from "@/src/features/auth/components/SocialAuthOptions";
import { useRegister } from "@/src/features/auth/useRegister";

export default function RegisterScreen() {
  const register = useRegister();

  return (
    <AuthEntryLayout
      footer={
        <AuthEntryFooter
          prompt="Already have an account?"
          label="Login"
          href="/(auth)/login"
        />
      }
    >
      <AuthHeading
        title="Create your account"
        subtitle="Be part of something fresh."
      />

      <View className="mt-8 gap-6">
        <AuthPhoneField
          value={register.phone}
          onChangeText={register.setPhone}
          onSubmit={register.handleSubmit}
          country={register.country}
          countries={register.countries}
          onSelectCountry={register.setCountryId}
          loadingCountries={register.isLoadingCountries}
          countryError={register.countryError}
          onRetryCountries={register.retryCountries}
          disabled={register.loading || Boolean(register.socialLoading)}
        />
        <AuthError message={register.error} />
        <AuthAction
          label="Register"
          onPress={register.handleSubmit}
          disabled={!register.canSubmit || Boolean(register.socialLoading)}
          loading={register.loading}
        />
      </View>

      <SocialAuthOptions
        prompt="Or register with"
        disabled={register.loading}
        loading={register.socialLoading}
        onContinue={register.handleSocial}
      />
    </AuthEntryLayout>
  );
}
