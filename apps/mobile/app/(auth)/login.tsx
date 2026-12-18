import { View } from "react-native";
import { AuthAction } from "@/src/features/auth/components/AuthAction";
import { AuthEntryFooter } from "@/src/features/auth/components/AuthEntryFooter";
import { AuthEntryLayout } from "@/src/features/auth/components/AuthEntryLayout";
import { AuthError } from "@/src/features/auth/components/AuthError";
import { AuthHeading } from "@/src/features/auth/components/AuthHeading";
import { AuthPhoneField } from "@/src/features/auth/components/AuthPhoneField";
import { SocialAuthOptions } from "@/src/features/auth/components/SocialAuthOptions";
import { useLogin } from "@/src/features/auth/useLogin";

export default function LoginScreen() {
  const login = useLogin();

  return (
    <AuthEntryLayout
      footer={
        <AuthEntryFooter
          prompt="Don't have an account?"
          label="Register"
          href="/(auth)/register"
        />
      }
    >
      <AuthHeading
        title="Log in to your account"
        subtitle="Your local market access starts here."
      />

      <View className="mt-8 gap-6">
        <AuthPhoneField
          value={login.phone}
          onChangeText={login.setPhone}
          onSubmit={login.handleSubmit}
          country={login.country}
          countries={login.countries}
          onSelectCountry={login.setCountryId}
          loadingCountries={login.isLoadingCountries}
          countryError={login.countryError}
          onRetryCountries={login.retryCountries}
          disabled={login.loading || Boolean(login.socialLoading)}
        />
        <AuthError message={login.error} />
        <AuthAction
          label="Login"
          onPress={login.handleSubmit}
          disabled={!login.canSubmit || Boolean(login.socialLoading)}
          loading={login.loading}
        />
      </View>

      <SocialAuthOptions
        prompt="Or log in with"
        disabled={login.loading}
        loading={login.socialLoading}
        onContinue={login.handleSocial}
      />
    </AuthEntryLayout>
  );
}
