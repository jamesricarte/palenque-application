import { useEffect, useRef, useState } from "react";
import { sendLoginCode, verifyLoginCode } from "@/services/authService";
import { usePhoneCountries } from "@/features/login/hooks/usePhoneCountries";
import { normalizePhone } from "@/utils/formatPhone";

const resendDelay = 120;

export function useLogin() {
  const request = useRef(false);
  const phoneCountries = usePhoneCountries();

  const [phoneInput, setPhoneInput] = useState("");
  const [phone, setPhone] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [resendAt, setResendAt] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const [busy, setBusy] = useState<
    "sending" | "verifying" | "resending" | null
  >(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!resendAt) return;

    const update = () =>
      setRemaining(Math.max(0, Math.ceil((resendAt - Date.now()) / 1000)));
    update();

    const timer = window.setInterval(update, 1000);

    return () => window.clearInterval(timer);
  }, [resendAt]);

  const run = async (action: typeof busy, operation: () => Promise<void>) => {
    if (request.current) return;

    request.current = true;
    setBusy(action);
    setError("");

    try {
      await operation();
    } catch (failure) {
      setError(
        failure instanceof Error ? failure.message : "Please try again.",
      );
    } finally {
      request.current = false;
      setBusy(null);
    }
  };

  const requestCode = (value: string) => {
    return sendLoginCode(value).then(() => {
      setPhone(value);
      setCode("");
      setRemaining(resendDelay);
      setResendAt(Date.now() + resendDelay * 1000);
    });
  };

  const start = () => {
    if (!phoneCountries.country) return;

    const normalized = normalizePhone(phoneInput, phoneCountries.country);

    if (!normalized) {
      setError("Enter a valid mobile number for the selected country.");
      return;
    }

    void run("sending", () => requestCode(normalized));
  };

  const verify = () => {
    if (!phone || code.length !== 6) return;

    void run("verifying", () => verifyLoginCode(phone, code));
  };

  const resend = () => {
    if (!phone || Date.now() < resendAt) return;

    void run("resending", () => requestCode(phone));
  };

  const editPhone = () => {
    setPhone(null);
    setCode("");
    setError("");
  };

  return {
    phoneInput,
    phoneCountries,
    setPhoneInput,
    phone,
    code,
    setCode: (value: string) => setCode(value.replace(/\D/g, "").slice(0, 6)),
    remaining,
    countdown: `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, "0")}`,
    busy,
    error,
    start,
    verify,
    resend,
    editPhone,
  };
}
