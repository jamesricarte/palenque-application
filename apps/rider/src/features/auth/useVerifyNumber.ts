import { useEffect, useRef, useState } from "react";
import { useRouter } from "expo-router";

import { supabase } from "@/src/config/supabaseClient";
import {
  clearPhoneOtpChallenge,
  getPhoneOtpChallenge,
  requestPhoneOtp,
} from "@/src/features/auth/phoneOtp";

const getSecondsRemaining = (deadline: number) =>
  Math.max(0, Math.ceil((deadline - Date.now()) / 1_000));

export default function useVerifyNumber() {
  const router = useRouter();
  const pending = useRef(false);

  const [challenge, setChallenge] = useState(getPhoneOtpChallenge);
  const [code, setCodeValue] = useState("");
  const [activity, setActivity] = useState<"verify" | "resend" | null>(null);
  const [error, setError] = useState("");
  const [remaining, setRemaining] = useState(() =>
    getSecondsRemaining(challenge?.resendAt ?? 0),
  );

  const deadline = challenge?.resendAt ?? 0;
  const canVerify = code.length === 6 && !activity;
  const canResend = remaining === 0 && !activity;
  const countdown = [Math.floor(remaining / 60), remaining % 60]
    .map((part) => String(part).padStart(2, "0"))
    .join(":");

  useEffect(() => {
    const seconds = getSecondsRemaining(deadline);

    setRemaining(seconds);
    if (seconds === 0) return;

    const interval = setInterval(() => {
      const next = getSecondsRemaining(deadline);

      setRemaining(next);
      if (next === 0) clearInterval(interval);
    }, 1_000);

    return () => clearInterval(interval);
  }, [deadline]);

  function setCode(value: string) {
    setCodeValue(value);
    setError("");
  }

  function changePhone() {
    if (pending.current) return;

    clearPhoneOtpChallenge();
    if (router.canGoBack()) router.back();
    else
      router.replace(challenge?.intent === "register" ? "/register" : "/login");
  }

  async function verify() {
    if (!challenge || !canVerify || pending.current) return;

    pending.current = true;
    setActivity("verify");
    setError("");

    try {
      const result = await supabase.auth.verifyOtp({
        phone: challenge.phone,
        token: code,
        type: "sms",
      });

      if (result.error) throw result.error;
      if (!result.data.session)
        throw new Error("Couldn't start your session. Try again.");

      clearPhoneOtpChallenge();
      if (router.canDismiss()) router.dismissAll();
      router.replace(
        challenge.intent === "register" ? "/complete-profile" : "/",
      );
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Couldn't verify the code. Try again.",
      );
    } finally {
      pending.current = false;
      setActivity(null);
    }
  }

  async function resend() {
    if (!challenge || !canResend || pending.current) return;

    pending.current = true;
    setActivity("resend");
    setError("");

    try {
      const next = await requestPhoneOtp(challenge.phone, challenge.intent);

      setChallenge(next);
      setCodeValue("");
      setRemaining(getSecondsRemaining(next.resendAt));
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Couldn't resend the code. Try again.",
      );
    } finally {
      pending.current = false;
      setActivity(null);
    }
  }

  return {
    challenge,
    activity,
    code,
    setCode,
    error,
    remaining,
    countdown,
    canVerify,
    canResend,
    changePhone,
    verify,
    resend,
  };
}
