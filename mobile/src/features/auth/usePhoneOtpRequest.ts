import { useRef, useState } from "react";
import { useNavigation, useRouter } from "expo-router";
import {
  buildPhoneNumber,
  OTP_RESEND_DELAY,
  requestPhoneOtp,
  type PhoneAuthIntent,
} from "@/src/features/auth/phoneAuth";
import { usePhoneCountries } from "@/src/features/auth/usePhoneCountries";
import type { SocialProvider } from "@/src/features/auth/socialAccount";
import { openSocialOAuth } from "@/src/features/auth/socialOAuth";
import { getErrorMessage } from "@/src/utils/getErrorMessage";

export function usePhoneOtpRequest(intent: PhoneAuthIntent) {
  const router = useRouter();
  const navigation = useNavigation();
  const countrySelection = usePhoneCountries();
  const submitting = useRef(false);

  const [phone, setPhoneValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState<SocialProvider | null>(
    null,
  );
  const [error, setError] = useState("");

  const countryCallingCode = countrySelection.country?.callingCode ?? "";
  const fullPhone = buildPhoneNumber(phone, countryCallingCode);
  const canSubmit = Boolean(
    fullPhone && countryCallingCode && !loading && !socialLoading,
  );

  function setPhone(value: string) {
    setPhoneValue(value);
    setError("");
  }

  function setCountryId(id: number) {
    countrySelection.setCountryId(id);
    setError("");
  }

  async function handleSubmit() {
    if (!fullPhone || !countryCallingCode || submitting.current) return;

    submitting.current = true;
    setLoading(true);
    setError("");

    try {
      await requestPhoneOtp(fullPhone, intent);
      if (!navigation.isFocused()) return;

      router.push({
        pathname: "/(auth)/verify-number",
        params: {
          phone: fullPhone,
          callingCode: countryCallingCode,
          intent,
          resendAfter: String(Date.now() + OTP_RESEND_DELAY),
        },
      });
    } catch (error: unknown) {
      if (navigation.isFocused()) {
        setError(getErrorMessage(error, "Couldn't send a code. Try again."));
      }
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  }

  async function handleSocial(provider: SocialProvider) {
    if (submitting.current) return;

    submitting.current = true;
    setSocialLoading(provider);
    setError("");

    try {
      if ((await openSocialOAuth(provider)) && navigation.isFocused()) {
        router.replace("/");
      }
    } catch (failure: unknown) {
      if (navigation.isFocused()) {
        setError(getErrorMessage(failure, "Couldn't sign in. Try again."));
      }
    } finally {
      submitting.current = false;
      setSocialLoading(null);
    }
  }

  return {
    ...countrySelection,
    phone,
    setPhone,
    countryCallingCode,
    setCountryId,
    loading,
    socialLoading,
    canSubmit,
    error,
    handleSubmit,
    handleSocial,
  };
}
