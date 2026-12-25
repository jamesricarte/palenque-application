import { Redirect } from "expo-router";
import { View } from "react-native";

import { AuthAction } from "@/src/features/auth/components/AuthAction";
import { AuthEntryFooter } from "@/src/features/auth/components/AuthEntryFooter";
import { AuthEntryLayout } from "@/src/features/auth/components/AuthEntryLayout";
import { AuthError } from "@/src/features/auth/components/AuthError";
import { AuthHeading } from "@/src/features/auth/components/AuthHeading";
import { AuthPhoneField } from "@/src/features/auth/components/AuthPhoneField";
import { AuthScreenLoading } from "@/src/features/auth/components/AuthScreenLoading";
import useRegister from "@/src/features/auth/useRegister";
import useAuth from "@/src/hooks/useAuth";

export default function RegisterScreen() {
  const auth = useAuth();
  const register = useRegister();

  if (auth.loading) return <AuthScreenLoading />;
  if (auth.session) return <Redirect href="/" />;

  return (
    <AuthEntryLayout
      footer={
        <AuthEntryFooter
          prompt="Already a Palenque rider?"
          label="Login"
          href="/(auth)/login"
        />
      }
    >
      <AuthHeading
        title="Become a Palenque rider"
        subtitle="Create an account to start delivering local market orders."
      />

      <View className="mt-8 gap-6">
        <AuthPhoneField
          value={register.phone}
          onChangeText={register.setPhone}
          onSubmit={register.submit}
          country={register.country}
          countries={register.countries}
          onSelectCountry={register.setCountryId}
          loadingCountries={register.isLoadingCountries}
          countryError={register.countryError}
          onRetryCountries={register.retryCountries}
          disabled={register.loading}
        />
        <AuthError message={register.error} />
        <AuthAction
          label="Register"
          onPress={register.submit}
          disabled={!register.canSubmit}
          loading={register.loading}
        />
      </View>
    </AuthEntryLayout>
  );
}
