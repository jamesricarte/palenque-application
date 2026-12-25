import { useRef, useState } from "react";
import { useRouter } from "expo-router";

import { riderApi } from "@/src/config/riderApi";
import useAuth from "@/src/hooks/useAuth";
import { useSnackbar } from "@/src/hooks/useSnackbar";

export default function useCompleteProfile() {
  const auth = useAuth();
  const router = useRouter();
  const snackbar = useSnackbar();
  const submitting = useRef(false);

  const [firstNameInput, setFirstName] = useState<string>();
  const [lastNameInput, setLastName] = useState<string>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const firstName = firstNameInput ?? auth.rider.firstName;
  const lastName = lastNameInput ?? auth.rider.lastName;
  const canSubmit = Boolean(firstName.trim() && lastName.trim() && !loading);

  async function submit() {
    if (!canSubmit || submitting.current || !auth.session || auth.isAdmin)
      return;

    submitting.current = true;
    setLoading(true);
    setError("");

    try {
      await riderApi("register", {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
      });
      snackbar.showSnackbarOnEntry("You’re registered as a rider!", {
        route: "dashboard",
        userId: auth.session.user.id,
      });
      await auth.refreshProfile();
      router.replace("/");
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Couldn't register as a rider. Try again.",
      );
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
    canSubmit,
    loading,
    error,
    submit,
  };
}
