import { Redirect } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { AuthAction } from "@/src/features/auth/components/AuthAction";
import { AuthError } from "@/src/features/auth/components/AuthError";
import { AuthHeading } from "@/src/features/auth/components/AuthHeading";
import { AuthStepLayout } from "@/src/features/auth/components/AuthStepLayout";
import { OtpInput } from "@/src/features/auth/components/OtpInput";
import useVerifyNumber from "@/src/features/auth/useVerifyNumber";

export default function VerifyNumberScreen() {
  const form = useVerifyNumber();

  if (!form.challenge) return <Redirect href="/" />;

  return (
    <AuthStepLayout
      step={form.challenge.intent === "register" ? 1 : undefined}
      footer={
        <>
          <AuthAction
            label="Verify Code"
            onPress={form.verify}
            disabled={!form.canVerify}
            loading={form.activity === "verify"}
          />
          <Pressable
            accessibilityRole="button"
            onPress={form.changePhone}
            disabled={Boolean(form.activity)}
            className="mt-1 min-h-14 items-center justify-center"
          >
            <Text className="text-center font-semibold text-base text-muted">
              Change mobile number
            </Text>
          </Pressable>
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
          <Text className="font-semibold text-ink">{form.challenge.phone}</Text>
        </Text>
        <OtpInput
          value={form.code}
          onChangeText={form.setCode}
          onSubmit={form.verify}
          disabled={Boolean(form.activity)}
          invalid={Boolean(form.error)}
        />
        <AuthError message={form.error} />
      </View>

      <View className="mt-5 items-center">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Resend code"
          onPress={form.resend}
          disabled={!form.canResend}
          className="min-h-14 justify-center"
        >
          <Text className="text-center font-semibold text-base text-ink">
            Didn’t receive a code?{" "}
            <Text
              className={
                form.canResend ? "text-primary-600" : "text-primary-600/60"
              }
            >
              {form.activity === "resend" ? "Sending…" : "Resend code"}
            </Text>
          </Text>
        </Pressable>
        {form.remaining > 0 ? (
          <Text className="text-center font-sans text-base text-muted">
            You can resend in {form.countdown}
          </Text>
        ) : null}
      </View>
    </AuthStepLayout>
  );
}
