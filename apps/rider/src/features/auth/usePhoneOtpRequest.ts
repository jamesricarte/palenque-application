import { getErrorMessage } from "@/src/utils/getErrorMessage";
import { useRef, useState } from "react";
import { useNavigation, useRouter } from "expo-router";

import {
  requestPhoneOtp,
  type PhoneOtpIntent,
} from "@/src/features/auth/phoneOtp";
import { usePhoneCountries } from "@/src/features/auth/usePhoneCountries";

export function usePhoneOtpRequest(intent: PhoneOtpIntent) {
  const router = useRouter();
  const navigation = useNavigation();
  const countrySelection = usePhoneCountries();
  const submitting = useRef(false);

  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const number =
    (countrySelection.country?.callingCode ?? "") +
    phone.replace(/\D/g, "").replace(/^0/, "");
  const canSubmit = /^\+[1-9]\d{6,14}$/.test(number) && !loading;

  async function submit() {
    if (!canSubmit || submitting.current) return;

    submitting.current = true;
    setLoading(true);
    setError("");

    try {
      await requestPhoneOtp(number, intent);
      if (navigation.isFocused()) router.push("/(auth)/verify-number");
    } catch (failure) {
      setError(getErrorMessage(failure, "Couldn't send a code. Try again."));
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  }

  return {
    ...countrySelection,
    phone,
    setPhone: (value: string) => { setPhone(value); setError(""); },
    setCountryId: (id: number) => { countrySelection.setCountryId(id); setError(""); },
    canSubmit,
    loading,
    error,
    submit,
  };
}
