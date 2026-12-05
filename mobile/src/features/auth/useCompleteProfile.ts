import { useEffect, useRef, useState } from "react";
import { useNavigation, useRouter } from "expo-router";
import { supabase } from "@/src/config/supabaseClient";
import {
  getVerifiedPhone,
  hasCompleteProfile,
} from "@/src/features/auth/phoneAuth";
import { useAuth } from "@/src/hooks/useAuth";
import { getErrorMessage } from "@/src/utils/getErrorMessage";

export function useCompleteProfile() {
  const router = useRouter();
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
  const canAccess = Boolean(
    !auth.isLoading &&
    verifiedPhone &&
    (admittedAccount === accountId || (!auth.profileError && !profileComplete)),
  );
  const isComplete = Boolean(firstName.trim() && lastName.trim());

  useEffect(() => {
    if (
      !accountId ||
      !verifiedPhone ||
      auth.isLoading ||
      auth.profileError ||
      profileComplete ||
      admittedAccount === accountId
    )
      return;

    setAdmittedAccount(accountId);
    setFirstName(auth.user?.first_name ?? "");
    setLastName(auth.user?.last_name ?? "");
    setEmail(auth.user?.email ?? "");
  }, [
    accountId,
    admittedAccount,
    auth.isLoading,
    auth.profileError,
    auth.user,
    profileComplete,
    verifiedPhone,
  ]);

  async function handleSave() {
    if (!session || !canAccess || !isComplete || submitting.current) return;

    const contactEmail = email.trim();

    if (contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) {
      setError("Enter a valid email address or leave it blank.");
      return;
    }

    const profile = {
      first_name_input: firstName.trim(),
      last_name_input: lastName.trim(),
      email_input: contactEmail || null,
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

      if (navigation.isFocused())
        router.replace("/(auth)/registration-complete");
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

  return {
    firstName,
    setFirstName,
    lastName,
    setLastName,
    email,
    setEmail,
    loading,
    error,
    isComplete,
    canAccess,
    profileSaved,
    isLoadingProfile: auth.isLoading,
    handleSave,
  };
}
