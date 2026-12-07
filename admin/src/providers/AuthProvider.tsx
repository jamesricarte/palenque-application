import type { Session } from "@supabase/supabase-js";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/config/supabase";
import { AuthContext, type AuthState } from "@/providers/authContext";
import { AdminApiError } from "@/services/adminApi";
import { verifyAdminSession } from "@/services/authService";

type SessionResult = {
  userId: string;
  token: string;
  state: Exclude<AuthState, { status: "loading" } | { status: "signed-out" }>;
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [result, setResult] = useState<SessionResult | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [signOutMessage, setSignOutMessage] = useState<string>();
  const [invalidToken, setInvalidToken] = useState<string>();

  const token = session?.access_token;
  const userId = session?.user.id;

  useEffect(() => {
    if (!supabase) return;

    const { data } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      if (nextSession) {
        setSignOutMessage(undefined);
        setInvalidToken(undefined);
      }
      if (event === "SIGNED_OUT") setResult(null);
    });

    return () => data.subscription.unsubscribe();
  }, []);

  const logout = useCallback(async () => {
    if (!supabase) return;

    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) throw error;
  }, []);

  const handleAccessError = useCallback(
    (error: unknown) => {
      if (!(error instanceof AdminApiError)) return false;

      if (error.status === 401) {
        setSignOutMessage("Your session expired. Log in again to continue.");
        setInvalidToken(token);
        void logout().catch(() => undefined);
        return true;
      }

      if (error.status === 403 && userId && token) {
        setResult({
          userId,
          token,
          state: {
            status: "denied",
            message: "This account does not have admin access.",
          },
        });
        return true;
      }

      return false;
    },
    [logout, token, userId],
  );

  useEffect(() => {
    if (!token || !userId) return;

    const request = new AbortController();

    void verifyAdminSession(token, request.signal)
      .then(({ admin }) => {
        if (request.signal.aborted) return;

        setResult({
          userId,
          token,
          state: { status: "authorized", admin, token },
        });
      })
      .catch((error: unknown) => {
        if (request.signal.aborted || handleAccessError(error)) return;

        setResult({
          userId,
          token,
          state: {
            status: "unavailable",
            message:
              error instanceof Error
                ? error.message
                : "Couldn't verify your admin session.",
          },
        });
      });

    return () => request.abort();
  }, [handleAccessError, retryCount, token, userId]);

  let state: AuthState = { status: "loading" };

  if (!supabase) {
    state = {
      status: "unavailable",
      message: "The admin connection is not configured.",
    };
  } else if (session === null || (token && token === invalidToken)) {
    state = { status: "signed-out", message: signOutMessage };
  } else if (result && result.userId === userId) {
    if (result.token === token || result.state.status === "authorized") {
      state = result.state;
    }
  }

  return (
    <AuthContext.Provider
      value={{
        state,
        retry: () => setRetryCount((count) => count + 1),
        logout,
        handleAccessError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
