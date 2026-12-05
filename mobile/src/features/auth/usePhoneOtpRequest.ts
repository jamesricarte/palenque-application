import { useRef, useState } from "react";
import { useNavigation, useRouter } from "expo-router";
import {
  buildPhoneNumber,
  OTP_RESEND_DELAY,
  requestPhoneOtp,
  type PhoneAuthIntent,
} from "@/src/features/auth/phoneAuth";
import { usePhoneCountries } from "@/src/features/auth/usePhoneCountries";
import { getErrorMessage } from "@/src/utils/getErrorMessage";

export function usePhoneOtpRequest(intent: PhoneAuthIntent) {
  const router = useRouter();
  const navigation = useNavigation();
  const countrySelection = usePhoneCountries();
  const submitting = useRef(false);

  const [phone, setPhoneValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const countryCallingCode = countrySelection.country?.callingCode ?? "";
  const fullPhone = buildPhoneNumber(phone, countryCallingCode);
  const canSubmit = Boolean(fullPhone && countryCallingCode && !loading);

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

  return {
    ...countrySelection,
    phone,
    setPhone,
    countryCallingCode,
    setCountryId,
    loading,
    canSubmit,
    error,
    handleSubmit,
  };
}
