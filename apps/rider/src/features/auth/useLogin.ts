import { usePhoneCountries } from "@/src/features/auth/usePhoneCountries";
import { useEffect, useState } from "react";
import { Alert } from "react-native";
import { useRouter } from "expo-router";
import { supabase } from "@/src/config/supabaseClient";
import { riderApi } from "@/src/config/riderApi";
import useAuth from "@/src/hooks/useAuth";

export default function useLogin() {
  const auth = useAuth();
  const router = useRouter();
  const countries = usePhoneCountries();
  const [register, setRegister] = useState(false);
  const [step, setStep] = useState<"phone" | "otp" | "names">(
    auth.session && !auth.enrolled ? "names" : "phone",
  );
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [busy, setBusy] = useState(false);
  const [resendSeconds, setResendSeconds] = useState(0);

  useEffect(() => {
    if (!resendSeconds) return;
    const timer = setTimeout(
      () => setResendSeconds((value) => Math.max(0, value - 1)),
      1000,
    );
    return () => clearTimeout(timer);
  }, [resendSeconds]);

  const resend = async () => {
    if (busy || resendSeconds) return;
    setBusy(true);
    try {
      const number =
        (countries.country?.callingCode || "") +
        phone.replace(/\D/g, "").replace(/^0/, "");
      const result = await supabase.auth.signInWithOtp({
        phone: number,
        options: { shouldCreateUser: register },
      });
      if (result.error) throw result.error;
      setResendSeconds(120);
    } catch (failure) {
      Alert.alert(
        "Unable to resend code",
        failure instanceof Error ? failure.message : "Please try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  const submit = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const number =
        (countries.country?.callingCode || "") +
        phone.replace(/\D/g, "").replace(/^0/, "");
      if (step === "phone") {
        if (!/^\+[1-9]\d{6,14}$/.test(number))
          throw new Error("Enter a valid mobile number.");
        const result = await supabase.auth.signInWithOtp({
          phone: number,
          options: { shouldCreateUser: register },
        });
        if (result.error) throw result.error;
        setResendSeconds(120);
        setStep("otp");
      } else if (step === "otp") {
        const result = await supabase.auth.verifyOtp({
          phone: number,
          token: otp,
          type: "sms",
        });
        if (result.error) throw result.error;
        if (register) setStep("names");
        else {
          await riderApi("list");
          await auth.refreshProfile();
          router.replace("/(tabs)/dashboard");
        }
      } else {
        if (!firstName.trim() || !lastName.trim())
          throw new Error("Enter your first and last name.");
        await riderApi("register", {
          firstName: firstName.trim(),
          lastName: lastName.trim(),
        });
        await auth.refreshProfile();
        router.replace("/(tabs)/dashboard");
      }
    } catch (error) {
      Alert.alert(
        "Unable to continue",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  return {
    resend,
    resendSeconds,
    countries,
    register,
    setRegister,
    changeNumber: () => {
      setStep("phone");
      setOtp("");
    },
    step,
    phone,
    setPhone,
    otp,
    setOtp,
    firstName,
    setFirstName,
    lastName,
    setLastName,
    busy,
    submit,
  };
}
