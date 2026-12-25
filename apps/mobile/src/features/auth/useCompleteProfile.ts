import { useEffect, useRef, useState } from "react";
import { useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import { supabase } from "@/src/config/supabaseClient";
import {
  getVerifiedPhone,
  hasCompleteProfile,
} from "@/src/features/auth/phoneAuth";
import { hasSocialIdentity } from "@/src/features/auth/socialAccount";
import { useSocialPhoneRegistration } from "@/src/features/auth/useSocialPhoneRegistration";
import { useAuth } from "@/src/hooks/useAuth";
import { getErrorMessage } from "@/src/utils/getErrorMessage";

export function useCompleteProfile() {
  const router = useRouter();
  const params = useLocalSearchParams<{ roleEnrollment?: string }>();
  const navigation = useNavigation();
  const auth = useAuth();
  const submitting = useRef(false);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [admittedAccount, setAdmittedAccount] = useState<string>();
  const [savedAccount, setSavedAccount] = useState<string>();

  const session = auth.session;
  const accountId = session?.user.id;
  const verifiedPhone = getVerifiedPhone(session?.user);
  const profileComplete = hasCompleteProfile(auth.user);
  const profileSaved = Boolean(accountId && savedAccount === accountId);
  const isSocial = Boolean(
    auth.requiresPhoneVerification || hasSocialIdentity(session?.user),
  );
  const needsPhone = Boolean(auth.requiresPhoneVerification && !verifiedPhone);
  const socialStep: 1 | 3 | undefined = isSocial
    ? needsPhone
      ? 1
      : 3
    : undefined;
  const providerEmail = isSocial ? session?.user.email?.trim() : "";
  const emailLocked = Boolean(providerEmail);
  const phoneVerification = useSocialPhoneRegistration(needsPhone, accountId);
  const canAccess = Boolean(
    !auth.isLoading &&
    auth.roles !== null &&
    !auth.roles?.includes("admin") &&
    (needsPhone ||
      (!auth.requiresPhoneVerification &&
        verifiedPhone &&
        (admittedAccount === accountId ||
          (!auth.profileError && !profileComplete)))),
  );
  const isComplete = Boolean(firstName.trim() && lastName.trim());

  useEffect(() => {
    if (
      !accountId ||
      (!verifiedPhone && !needsPhone) ||
      auth.isLoading ||
      auth.profileError ||
      profileComplete ||
      admittedAccount === accountId
    )
      return;

    setAdmittedAccount(accountId);
    setFirstName(auth.user?.first_name ?? "");
    setLastName(auth.user?.last_name ?? "");
    setEmail(providerEmail || auth.user?.email || "");
  }, [
    accountId,
    admittedAccount,
    auth.isLoading,
    auth.profileError,
    auth.user,
    needsPhone,
    profileComplete,
    providerEmail,
    verifiedPhone,
  ]);

  async function handleSave() {
    if (
      !session ||
      !canAccess ||
      !verifiedPhone ||
      auth.requiresPhoneVerification ||
      !isComplete ||
      submitting.current
    )
      return;

    const contactEmail = providerEmail || email.trim();

    if (contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) {
      setError("Enter a valid email address or leave it blank.");
      return;
    }

    const profile = {
      first_name_input: firstName.trim(),
      last_name_input: lastName.trim(),
      ...(contactEmail ? { email_input: contactEmail } : {}),
    };

    submitting.current = true;
    setLoading(true);
    setError("");

    try {
      if (!profileSaved) {
        const { error } = await supabase.rpc("complete_phone_profile", profile);

        if (error) throw error;

        setSavedAccount(session.user.id);
      }

      const refreshedProfile = await auth.fetchUserData(session);

      if (!hasCompleteProfile(refreshedProfile)) {
        throw new Error("Couldn't load your saved profile. Try again.");
      }

      if (!navigation.isFocused()) return;

      if (params.roleEnrollment === "consumer") {
        router.replace({
          pathname: "/(auth)/registration-complete",
          params: { roleEnrollment: "consumer" },
        });
      } else {
        router.replace("/(auth)/registration-complete");
      }
    } catch (error: unknown) {
      if (navigation.isFocused()) {
        setError(
          getErrorMessage(error, "Couldn't save your profile. Try again."),
        );
      }
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  }

  async function handleCancelSocial() {
    if (!needsPhone || phoneVerification.loading || submitting.current) return;

    try {
      await auth.logout();
    } catch (failure: unknown) {
      setError(getErrorMessage(failure, "Couldn't cancel sign-in. Try again."));
    }
  }

  return {
    firstName,
    setFirstName,
    lastName,
    setLastName,
    email,
    emailLocked,
    setEmail,
    loading,
    error,
    isComplete,
    canAccess,
    profileSaved,
    isLoadingProfile: auth.isLoading,
    isSocial,
    socialStep,
    verifiedPhone,
    phoneVerification,
    handleCancelSocial,
    handleSave,
  };
}
