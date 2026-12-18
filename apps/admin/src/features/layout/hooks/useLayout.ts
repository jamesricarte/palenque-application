import { useRef, useState } from "react";
import { useAuth } from "@/hooks/useAuth";

export function useLayout() {
  const auth = useAuth();
  const signingOut = useRef(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const signOut = async () => {
    if (signingOut.current) return;

    signingOut.current = true;
    setBusy(true);
    setError("");

    try {
      await auth.logout();
    } catch {
      setError("Couldn't log out. Please try again.");
    } finally {
      signingOut.current = false;
      setBusy(false);
    }
  };

  return {
    busy,
    error,
    signOut,
    phone: auth.state.status === "authorized" ? auth.state.admin.phone : null,
  };
}
