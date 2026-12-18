import { Redirect } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { AuthAction } from "@/src/features/auth/components/AuthAction";
import { AuthError } from "@/src/features/auth/components/AuthError";
import { AuthHeading } from "@/src/features/auth/components/AuthHeading";
import { AuthStepLayout } from "@/src/features/auth/components/AuthStepLayout";
import { OtpInput } from "@/src/features/auth/components/OtpInput";
import { useVerifyNumber } from "@/src/features/auth/useVerifyNumber";

export default function VerifyNumberScreen() {
  const verifyNumber = useVerifyNumber();
  const registrationStep = verifyNumber.isSocialRegistration ? 2 : 1;
  const canResend = !verifyNumber.loading && verifyNumber.resendTimeout === 0;
  const resendMinutes = String(
    Math.floor(verifyNumber.resendTimeout / 60),
  ).padStart(2, "0");
  const resendSeconds = String(verifyNumber.resendTimeout % 60).padStart(
    2,
    "0",
  );

  if (!verifyNumber.isValidChallenge) return <Redirect href="/" />;

  return (
    <AuthStepLayout
      step={verifyNumber.isRegistration ? registrationStep : undefined}
      totalSteps={verifyNumber.isSocialRegistration ? 3 : 2}
      footer={
        <>
          <AuthAction
            label={verifyNumber.isVerified ? "Try again" : "Verify Code"}
            onPress={verifyNumber.handleVerify}
            disabled={!verifyNumber.canVerify}
            loading={verifyNumber.loading && !verifyNumber.resending}
          />
          {!verifyNumber.isVerified ? (
            <Pressable
              accessibilityRole="button"
              onPress={verifyNumber.handleChangePhone}
              disabled={verifyNumber.loading}
              className="mt-1 min-h-14 items-center justify-center disabled:opacity-60"
            >
              <Text className="text-center font-semibold text-base text-muted">
                Change mobile number
              </Text>
            </Pressable>
          ) : null}
        </>
      }
    >
      <AuthHeading
        title="Verify your number"
        subtitle="Enter the 6-digit code sent to your mobile."
      />

      <View className="mt-8 gap-5">
        <Text className="font-sans text-base text-muted">
          Code sent to{" "}
          <Text className="font-semibold text-ink">{verifyNumber.phone}</Text>
        </Text>
        <OtpInput
          value={verifyNumber.code}
          onChangeText={verifyNumber.setCode}
          onSubmit={verifyNumber.handleVerify}
          disabled={verifyNumber.loading || verifyNumber.isVerified}
          invalid={Boolean(verifyNumber.error)}
        />
        <AuthError message={verifyNumber.error} />
      </View>

      {!verifyNumber.isVerified ? (
        <View className="mt-5 items-center">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Resend code"
            accessibilityState={{
              disabled: !canResend,
              busy: verifyNumber.resending,
            }}
            onPress={verifyNumber.handleResend}
            disabled={!canResend}
            className="min-h-14 justify-center"
          >
            <Text className="text-center font-semibold text-base text-ink">
              Didn’t receive a code?{" "}
              <Text
                className={
                  canResend ? "text-primary-600" : "text-primary-600/60"
                }
              >
                {verifyNumber.resending ? "Sending…" : "Resend code"}
              </Text>
            </Text>
          </Pressable>

          {verifyNumber.resendTimeout > 0 ? (
            <Text className="text-center font-sans text-base text-muted">
              You can resend in {resendMinutes}:{resendSeconds}
            </Text>
          ) : null}
        </View>
      ) : null}
    </AuthStepLayout>
  );
}
