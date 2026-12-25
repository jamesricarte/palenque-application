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
import { registerConsumerRole } from "@/src/features/auth/registerConsumerRole";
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
    social?: string;
    resendAfter?: string;
  }>();
  const router = useRouter();
  const navigation = useNavigation();
  const resetAuthStack = useResetAuthStack();
  const auth = useAuth();
  const snackbar = useSnackbar();
  const submitting = useRef(false);
  const didNavigate = useRef(false);

  const [code, setCodeValue] = useState("");
  const [verifiedAccount, setVerifiedAccount] = useState<string | null>(null);
  const [request, setRequest] = useState<"verify" | "resend" | "enroll" | null>(
    null,
  );
  const [enrollmentError, setEnrollmentError] = useState("");
  const [error, setError] = useState("");
  const [resendAfter, setResendAfter] = useState(() => {
    const deadline = Number(params.resendAfter);

    return Number.isFinite(deadline)
      ? Math.min(deadline, Date.now() + OTP_RESEND_DELAY)
      : 0;
  });
  const [now, setNow] = useState(Date.now);

  const isSocialRegistration = params.social === "register";
  const isRegistration = isSocialRegistration || params.intent === "register";
  const isVerified = verifiedAccount !== null;
  const activeAccount = auth.session?.user.id;
  const challengePhone = params.phone;
  const isValidChallenge = Boolean(
    isE164Phone(challengePhone) &&
    (isSocialRegistration
      ? activeAccount &&
        (auth.requiresPhoneVerification || isVerified || request === "verify")
      : params.social === undefined &&
        !auth.requiresPhoneVerification &&
        (params.intent === "login" || params.intent === "register")),
  );
  const profileComplete = hasCompleteProfile(auth.user);
  const profileError = isVerified ? auth.profileError : "";
  const isAdmin = auth.roles?.includes("admin") ?? false;
  const hasConsumerRole = auth.roles?.includes("consumer") ?? false;
  const loading = Boolean(
    request ||
    (isVerified &&
      (!activeAccount || auth.isLoading || auth.requiresPhoneVerification)),
  );
  const canVerify =
    !loading &&
    isValidChallenge &&
    (isVerified ? Boolean(profileError) : code.length === OTP_LENGTH);
  const resendTimeout = Math.max(0, Math.ceil((resendAfter - now) / 1000));
  const callingCode = params.callingCode;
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

  const enrollConsumer = useCallback(async () => {
    if (!auth.session || isAdmin || submitting.current) return;

    submitting.current = true;
    setRequest("enroll");
    setEnrollmentError("");

    try {
      await registerConsumerRole();
      const registeredProfile = await auth.fetchUserData(auth.session);

      if (!hasCompleteProfile(registeredProfile)) {
        throw new Error("Couldn't load your registered profile. Try again.");
      }
      if (!navigation.isFocused()) return;

      didNavigate.current = true;
      snackbar.showSnackbarOnConsumerEntry("You’re registered as a consumer.");
      if (router.canDismiss()) router.dismissAll();
      router.replace(CONSUMER_HOME_ROUTE);
    } catch (failure) {
      if (navigation.isFocused()) {
        setEnrollmentError(
          getErrorMessage(
            failure,
            "Couldn't register this account. Try again.",
          ),
        );
      }
    } finally {
      submitting.current = false;
      setRequest(null);
    }
  }, [auth.fetchUserData, auth.session, isAdmin, navigation, router, snackbar]);

  useFocusEffect(
    useCallback(() => {
      if (didNavigate.current) return;

      if (verifiedAccount && auth.requiresSignIn) {
        didNavigate.current = true;
        if (router.canDismiss()) router.dismissAll();
        router.replace("/(auth)/login");
        return;
      }

      if (
        !verifiedAccount ||
        verifiedAccount !== activeAccount ||
        auth.isLoading ||
        auth.requiresPhoneVerification ||
        profileError ||
        enrollmentError ||
        request
      ) {
        return;
      }

      if (isAdmin || (!hasConsumerRole && !isRegistration)) {
        didNavigate.current = true;
        if (router.canDismiss()) router.dismissAll();
        router.replace("/");
      } else if (profileComplete && !hasConsumerRole) {
        void enrollConsumer();
      } else if (profileComplete) {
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
      } else if (resetAuthStack()) {
        didNavigate.current = true;
      }
    }, [
      activeAccount,
      isSocialRegistration,
      isRegistration,
      isAdmin,
      hasConsumerRole,
      enrollmentError,
      enrollConsumer,
      request,
      snackbar,
      auth.isLoading,
      auth.requiresPhoneVerification,
      auth.requiresSignIn,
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

    if (verifiedAccount && enrollmentError) {
      await enrollConsumer();
      return;
    }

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
        (isSocialRegistration &&
          (data.session.user.id !== activeAccount ||
            needsSocialPhoneVerification(data.session)))
      ) {
        if (data.session && isSocialRegistration)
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

  async function handleResend() {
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
  }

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

  return {
    phone,
    isRegistration,
    isSocialRegistration,
    isValidChallenge,
    isVerified,
    code,
    setCode,
    error: error || profileError || enrollmentError,
    loading,
    resending: request === "resend",
    canVerify,
    resendTimeout,
    handleVerify,
    handleResend,
    handleChangePhone,
  };
}
