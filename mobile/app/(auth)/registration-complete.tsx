import { Redirect } from "expo-router";
import { View } from "react-native";
import { AuthAction } from "@/src/features/auth/components/AuthAction";
import { AuthHeading } from "@/src/features/auth/components/AuthHeading";
import { AuthScreenLoading } from "@/src/features/auth/components/AuthScreenLoading";
import { AuthStepLayout } from "@/src/features/auth/components/AuthStepLayout";
import { useRegistrationComplete } from "@/src/features/auth/useRegistrationComplete";

export default function RegistrationCompleteScreen() {
  const registrationComplete = useRegistrationComplete();

  if (registrationComplete.isLoadingProfile) return <AuthScreenLoading />;
  if (!registrationComplete.canAccess) return <Redirect href="/" />;

  return (
    <AuthStepLayout
      footer={
        <AuthAction
          label="Proceed to Home Screen"
          onPress={registrationComplete.handleContinue}
        />
      }
    >
      <View className="items-center gap-10 pt-7">
        <View
          accessible={false}
          className="size-[200px] rounded-full bg-primary-500/30"
        />
        <AuthHeading
          title="Welcome to Palenque!"
          subtitle="Your account has been successfully created."
          centered
        />
      </View>
    </AuthStepLayout>
  );
}
