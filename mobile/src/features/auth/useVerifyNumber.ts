import { useCallback, useEffect, useRef, useState } from "react";
import {
  useFocusEffect,
  useLocalSearchParams,
  useNavigation,
  useRouter,
} from "expo-router";
import { supabase } from "@/src/config/supabaseClient";
import {
  CONSUMER_HOME_ROUTE,
  getVerifiedPhone,
  hasCompleteProfile,
  isE164Phone,
  OTP_LENGTH,
  OTP_RESEND_DELAY,
  requestPhoneOtp,
} from "@/src/features/auth/phoneAuth";
import { useSnackbar } from "@/src/hooks/useSnackbar";
import { useAuth } from "@/src/hooks/useAuth";
import { getErrorMessage } from "@/src/utils/getErrorMessage";

export function useVerifyNumber() {
  const params = useLocalSearchParams<{
    phone?: string;
    callingCode?: string;
    intent?: "login" | "register";
    resendAfter?: string;
  }>();
  const router = useRouter();
  const navigation = useNavigation();
  const auth = useAuth();
  const snackbar = useSnackbar();
  const submitting = useRef(false);
  const didNavigate = useRef(false);

  const [code, setCodeValue] = useState("");
  const [verifiedAccount, setVerifiedAccount] = useState<string | null>(null);
  const [request, setRequest] = useState<"verify" | "resend" | null>(null);
  const [error, setError] = useState("");
  const [resendAfter, setResendAfter] = useState(() => {
    const deadline = Number(params.resendAfter);

    return Number.isFinite(deadline)
      ? Math.min(deadline, Date.now() + OTP_RESEND_DELAY)
      : 0;
  });
  const [now, setNow] = useState(Date.now);

  const isValidChallenge = Boolean(
    isE164Phone(params.phone) &&
    (params.intent === "login" || params.intent === "register"),
  );
  const isRegistration = params.intent === "register";
  const isVerified = verifiedAccount !== null;
  const activeAccount = auth.session?.user.id;
  const profileComplete = hasCompleteProfile(auth.user);
  const profileError = isVerified ? auth.profileError : "";
  const loading = Boolean(
    request || (isVerified && (!activeAccount || auth.isLoading)),
  );
  const canVerify =
    !loading &&
    isValidChallenge &&
    (isVerified ? Boolean(profileError) : code.length === OTP_LENGTH);
  const resendTimeout = Math.max(0, Math.ceil((resendAfter - now) / 1000));
  const callingCode = params.callingCode;
  const nationalNumber =
    callingCode && params.phone?.startsWith(callingCode)
      ? params.phone.slice(callingCode.length)
      : null;
  const phone =
    nationalNumber && /^\+[1-9]\d{0,2}$/.test(callingCode ?? "")
      ? `${callingCode} ${nationalNumber[0]}XX XXX ${nationalNumber.slice(-4)}`
      : params.phone
        ? `••• ${params.phone.slice(-4)}`
        : "";

  useEffect(() => {
    if (!resendAfter) return;

    const startedAt = Date.now();
    if (resendAfter <= startedAt) {
      setNow(startedAt);
      return;
    }

    const timer = setInterval(() => {
      const timestamp = Date.now();

      setNow(timestamp);
      if (timestamp >= resendAfter) clearInterval(timer);
    }, 250);

    return () => clearInterval(timer);
  }, [resendAfter]);

  useFocusEffect(
    useCallback(() => {
      if (
        !verifiedAccount ||
        verifiedAccount !== activeAccount ||
        auth.isLoading ||
        profileError ||
        didNavigate.current
      ) {
        return;
      }

      if (profileComplete) {
        didNavigate.current = true;
        if (!isRegistration) {
          snackbar.showSnackbarOnConsumerEntry(
            "You’re logged in! Let’s find something fresh.",
          );
        }
        if (router.canDismiss()) router.dismissAll();
        router.replace(CONSUMER_HOME_ROUTE);
      } else {
        const rootState = navigation.getState();

        if (!rootState) return;

        didNavigate.current = true;

        navigation.dispatch({
          type: "RESET",
          target: rootState.key,
          payload: {
            key: rootState.key,
            routeKeySeq: rootState.routeKeySeq,
            routeNames: rootState.routeNames,
            type: rootState.type,
            stale: false,
            index: 0,
            routes: [{ name: "(auth)/complete-profile" }],
          },
        });
      }
    }, [
      activeAccount,
      isRegistration,
      snackbar,
      auth.isLoading,
      profileComplete,
      profileError,
      router,
      navigation,
      verifiedAccount,
    ]),
  );

  function setCode(value: string) {
    setCodeValue(value.replace(/\D/g, "").slice(0, OTP_LENGTH));
    setError("");
  }

  async function handleVerify() {
    if (!canVerify || !isE164Phone(params.phone) || submitting.current) return;

    submitting.current = true;
    setRequest("verify");
    setError("");

    try {
      if (verifiedAccount) {
        await auth.fetchUserData(auth.session);
        return;
      }

      const { data, error } = await supabase.auth.verifyOtp({
        phone: params.phone,
        token: code,
        type: "sms",
      });

      if (error?.code === "otp_expired") {
        throw new Error(
          "That code is incorrect or has expired. Try again or request a new code.",
        );
      }

      if (error) throw error;

      if (
        !data.session ||
        getVerifiedPhone(data.session.user) !== params.phone
      ) {
        throw new Error(
          "Couldn't verify this mobile number. Please try again.",
        );
      }

      if (navigation.isFocused()) setVerifiedAccount(data.session.user.id);
    } catch (error: unknown) {
      if (navigation.isFocused()) {
        setError(
          getErrorMessage(error, "Couldn't verify your code. Try again."),
        );
      }
    } finally {
      submitting.current = false;
      setRequest(null);
    }
  }

  async function handleResend() {
    if (
      !isValidChallenge ||
      !isE164Phone(params.phone) ||
      isVerified ||
      Date.now() < resendAfter ||
      submitting.current
    ) {
      return;
    }

    submitting.current = true;
    setRequest("resend");
    setError("");

    try {
      await requestPhoneOtp(
        params.phone,
        isRegistration ? "register" : "login",
      );

      if (!navigation.isFocused()) return;

      const timestamp = Date.now();

      setNow(timestamp);
      setResendAfter(timestamp + OTP_RESEND_DELAY);
      setCodeValue("");
    } catch (error: unknown) {
      if (navigation.isFocused()) {
        setError(
          getErrorMessage(error, "Couldn't resend the code. Try again."),
        );
      }
    } finally {
      submitting.current = false;
      setRequest(null);
    }
  }

  function handleChangePhone() {
    if (submitting.current || isVerified) return;

    router.dismissTo(isRegistration ? "/(auth)/register" : "/(auth)/login");
  }

  return {
    phone,
    isRegistration,
    isValidChallenge,
    isVerified,
    code,
    setCode,
    error: error || profileError,
    loading,
    resending: request === "resend",
    canVerify,
    resendTimeout,
    handleVerify,
    handleResend,
    handleChangePhone,
  };
}
