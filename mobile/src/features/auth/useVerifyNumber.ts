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
  getAccountPhone,
  getVerifiedPhone,
  hasCompleteProfile,
  isE164Phone,
  OTP_LENGTH,
  OTP_RESEND_DELAY,
  requestPhoneOtp,
  requestSocialRegistrationOtp,
} from "@/src/features/auth/phoneAuth";
import { needsSocialPhoneVerification } from "@/src/features/auth/socialAccount";
import { useResetAuthStack } from "@/src/features/auth/useResetAuthStack";
import { useSnackbar } from "@/src/hooks/useSnackbar";
import { useAuth } from "@/src/hooks/useAuth";
import { getErrorMessage } from "@/src/utils/getErrorMessage";

export function useVerifyNumber() {
  const params = useLocalSearchParams<{
    phone?: string;
    callingCode?: string;
    intent?: "login" | "register";
    social?: "login" | "register";
    resendAfter?: string;
  }>();
  const router = useRouter();
  const navigation = useNavigation();
  const resetAuthStack = useResetAuthStack();
  const auth = useAuth();
  const snackbar = useSnackbar();
  const submitting = useRef(false);
  const didNavigate = useRef(false);
  const didRequestInitialCode = useRef(false);

  const [code, setCodeValue] = useState("");
  const [verifiedAccount, setVerifiedAccount] = useState<string | null>(null);
  const [request, setRequest] = useState<"verify" | "resend" | "cancel" | null>(
    null,
  );
  const [error, setError] = useState("");
  const [resendAfter, setResendAfter] = useState(() => {
    const deadline = params.social === "login" ? 0 : Number(params.resendAfter);

    return Number.isFinite(deadline)
      ? Math.min(deadline, Date.now() + OTP_RESEND_DELAY)
      : 0;
  });
  const [now, setNow] = useState(Date.now);

  const isSocialRegistration = params.social === "register";
  const isSocialLogin = params.social === "login";
  const isSocial = isSocialRegistration || isSocialLogin;
  const isRegistration = isSocialRegistration || params.intent === "register";
  const isVerified = verifiedAccount !== null;
  const activeAccount = auth.session?.user.id;
  const challengePhone = isSocialLogin
    ? getVerifiedPhone(auth.session?.user)
    : params.phone;
  const isValidChallenge = Boolean(
    isE164Phone(challengePhone) &&
    (isSocial
      ? activeAccount &&
        (auth.requiresPhoneVerification || isVerified || request === "verify")
      : !auth.requiresPhoneVerification &&
        (params.intent === "login" || params.intent === "register")),
  );
  const profileComplete = hasCompleteProfile(auth.user);
  const profileError = isVerified ? auth.profileError : "";
  const loading = Boolean(
    request ||
    (isVerified &&
      (!activeAccount || auth.isLoading || auth.requiresPhoneVerification)),
  );
  const canVerify =
    !loading &&
    isValidChallenge &&
    !(isSocialLogin && resendAfter === 0) &&
    (isVerified ? Boolean(profileError) : code.length === OTP_LENGTH);
  const resendTimeout = Math.max(0, Math.ceil((resendAfter - now) / 1000));
  const canRequestCode = isSocialLogin && resendAfter === 0;
  const callingCode =
    params.callingCode ?? (challengePhone?.startsWith("+63") ? "+63" : null);
  const nationalNumber =
    callingCode && challengePhone?.startsWith(callingCode)
      ? challengePhone.slice(callingCode.length)
      : null;
  const phone =
    nationalNumber && /^\+[1-9]\d{0,2}$/.test(callingCode ?? "")
      ? `${callingCode} ${nationalNumber[0]}XX XXX ${nationalNumber.slice(-4)}`
      : challengePhone
        ? `••• ${challengePhone.slice(-4)}`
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
        auth.requiresPhoneVerification ||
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
      } else if (isSocialRegistration) {
        didNavigate.current = true;
        router.dismissTo("/(auth)/complete-profile");
      } else if (resetAuthStack("(auth)/complete-profile")) {
        didNavigate.current = true;
      }
    }, [
      activeAccount,
      isSocialRegistration,
      isRegistration,
      snackbar,
      auth.isLoading,
      auth.requiresPhoneVerification,
      profileComplete,
      profileError,
      router,
      resetAuthStack,
      verifiedAccount,
    ]),
  );

  function setCode(value: string) {
    setCodeValue(value.replace(/\D/g, "").slice(0, OTP_LENGTH));
    setError("");
  }

  async function handleVerify() {
    if (!canVerify || !isE164Phone(challengePhone) || submitting.current)
      return;

    submitting.current = true;
    setRequest("verify");
    setError("");

    try {
      if (verifiedAccount) {
        await auth.fetchUserData(auth.session);
        return;
      }

      const { data, error } = await supabase.auth.verifyOtp({
        phone: challengePhone,
        token: code,
        type:
          isSocialRegistration &&
          getAccountPhone(auth.session?.user) !== challengePhone
            ? "phone_change"
            : "sms",
      });

      if (error?.code === "otp_expired") {
        throw new Error(
          "That code is incorrect or has expired. Try again or request a new code.",
        );
      }

      if (error) throw error;

      if (
        !data.session ||
        getVerifiedPhone(data.session.user) !== challengePhone ||
        (isSocial &&
          (data.session.user.id !== activeAccount ||
            needsSocialPhoneVerification(data.session)))
      ) {
        if (data.session && isSocial)
          await supabase.auth.signOut({ scope: "local" });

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

  const handleResend = useCallback(async () => {
    if (
      !isValidChallenge ||
      !isE164Phone(challengePhone) ||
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
      if (isSocialRegistration && activeAccount) {
        await requestSocialRegistrationOtp(challengePhone, activeAccount);
      } else {
        await requestPhoneOtp(
          challengePhone,
          isRegistration ? "register" : "login",
        );
      }

      const timestamp = Date.now();
      const deadline = timestamp + OTP_RESEND_DELAY;

      if (!navigation.isFocused()) return;
      setNow(timestamp);
      setResendAfter(deadline);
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
  }, [
    activeAccount,
    challengePhone,
    isRegistration,
    isSocialRegistration,
    isValidChallenge,
    isVerified,
    navigation,
    resendAfter,
  ]);

  useFocusEffect(
    useCallback(() => {
      if (!canRequestCode || !isValidChallenge || didRequestInitialCode.current)
        return;

      didRequestInitialCode.current = true;
      void handleResend();
    }, [canRequestCode, handleResend, isValidChallenge]),
  );

  function handleChangePhone() {
    if (submitting.current || isVerified) return;

    router.dismissTo(
      isSocialRegistration
        ? "/(auth)/complete-profile"
        : isRegistration
          ? "/(auth)/register"
          : "/(auth)/login",
    );
  }

  async function handleCancelSocial() {
    if (!isSocialLogin || submitting.current) return;

    submitting.current = true;
    setRequest("cancel");

    try {
      await auth.logout();
    } catch (failure: unknown) {
      setError(getErrorMessage(failure, "Couldn't cancel sign-in. Try again."));
    } finally {
      submitting.current = false;
      setRequest(null);
    }
  }

  return {
    phone,
    isRegistration,
    isSocial,
    canChangePhone: !isSocialLogin,
    canRequestCode,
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
    handleCancelSocial,
  };
}
