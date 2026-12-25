import { Redirect } from "expo-router";
import { View } from "react-native";

import { AuthAction } from "@/src/features/auth/components/AuthAction";
import { AuthEntryFooter } from "@/src/features/auth/components/AuthEntryFooter";
import { AuthEntryLayout } from "@/src/features/auth/components/AuthEntryLayout";
import { AuthError } from "@/src/features/auth/components/AuthError";
import { AuthHeading } from "@/src/features/auth/components/AuthHeading";
import { AuthPhoneField } from "@/src/features/auth/components/AuthPhoneField";
import { AuthScreenLoading } from "@/src/features/auth/components/AuthScreenLoading";
import useLogin from "@/src/features/auth/useLogin";
import useAuth from "@/src/hooks/useAuth";

export default function LoginScreen() {
  const auth = useAuth();
  const login = useLogin();

  if (auth.loading) return <AuthScreenLoading />;
  if (auth.session) return <Redirect href="/" />;

  return (
    <AuthEntryLayout
      footer={
        <AuthEntryFooter
          prompt="New to Palenque Rider?"
          label="Register"
          href="/(auth)/register"
        />
      }
    >
      <AuthHeading
        title="Log in to Palenque Rider"
        subtitle="Pick up and deliver orders from your local market."
      />

      <View className="mt-8 gap-6">
        <AuthPhoneField
          value={login.phone}
          onChangeText={login.setPhone}
          onSubmit={login.submit}
          country={login.country}
          countries={login.countries}
          onSelectCountry={login.setCountryId}
          loadingCountries={login.isLoadingCountries}
          countryError={login.countryError}
          onRetryCountries={login.retryCountries}
          disabled={login.loading}
        />
        <AuthError message={login.error} />
        <AuthAction
          label="Login"
          onPress={login.submit}
          disabled={!login.canSubmit}
          loading={login.loading}
        />
      </View>
    </AuthEntryLayout>
  );
}
