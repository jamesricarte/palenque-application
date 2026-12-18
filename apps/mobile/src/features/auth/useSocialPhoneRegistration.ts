import { useRef, useState } from "react";
import { useNavigation, useRouter } from "expo-router";
import {
  buildPhoneNumber,
  OTP_RESEND_DELAY,
  requestSocialRegistrationOtp,
} from "@/src/features/auth/phoneAuth";
import { usePhoneCountries } from "@/src/features/auth/usePhoneCountries";
import { getErrorMessage } from "@/src/utils/getErrorMessage";

export function useSocialPhoneRegistration(
  enabled: boolean,
  accountId?: string,
) {
  const router = useRouter();
  const navigation = useNavigation();
  const countrySelection = usePhoneCountries(enabled);
  const submitting = useRef(false);
  const previous = useRef<
    { accountId: string; phone: string; resendAfter: number } | undefined
  >(undefined);

  const [phone, setPhoneValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const callingCode = countrySelection.country?.callingCode ?? "";
  const fullPhone = callingCode && buildPhoneNumber(phone, callingCode);

  function setPhone(value: string) {
    setPhoneValue(value);
    setError("");
  }

  function setCountryId(id: number) {
    countrySelection.setCountryId(id);
    setError("");
  }

  async function handleSubmit() {
    if (!enabled || !accountId || !fullPhone || submitting.current) return;

    submitting.current = true;
    setLoading(true);
    setError("");

    try {
      const challenge = previous.current;
      let resendAfter = challenge?.resendAfter ?? 0;

      if (
        challenge?.accountId !== accountId ||
        challenge.phone !== fullPhone ||
        resendAfter <= Date.now()
      ) {
        await requestSocialRegistrationOtp(fullPhone, accountId);
        resendAfter = Date.now() + OTP_RESEND_DELAY;
        previous.current = { accountId, phone: fullPhone, resendAfter };
      }

      if (!navigation.isFocused()) return;

      router.push({
        pathname: "/(auth)/verify-number",
        params: {
          phone: fullPhone,
          callingCode,
          social: "register",
          resendAfter: String(resendAfter),
        },
      });
    } catch (failure: unknown) {
      if (navigation.isFocused()) {
        setError(getErrorMessage(failure, "Couldn't send a code. Try again."));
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
    setCountryId,
    loading,
    canSubmit: Boolean(enabled && fullPhone && !loading),
    error,
    handleSubmit,
  };
}
