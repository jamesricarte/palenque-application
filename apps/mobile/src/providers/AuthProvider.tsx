import React, {
  createContext,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { signOutWithPushCleanup } from "@palenque/native-notifications";
import { supabase } from "@/src/config/supabaseClient";
import { Session } from "@supabase/supabase-js";
import { router } from "expo-router";
import { getVerifiedPhone } from "@/src/features/auth/phoneAuth";
import {
  isRejectedSession,
  validateStoredSession,
} from "@/src/features/auth/validateStoredSession";
import { needsSocialPhoneVerification } from "@/src/features/auth/socialAccount";

type userType = {
  status: string;
  user_id: string;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  delivery_address: string | null;
  phone: string;
  profile_image_path: string | null;
  profile_image_url: string | null;
};

type vendorDataType = {
  id: string;
  description: string;
  vendor_status: string;
  market_id: number;
};

type AuthContextType = {
  session: Session | null;
  roles: readonly string[] | null;
  requiresPhoneVerification: boolean;
  requiresSignIn: boolean;
  user: userType | null;
  vendorData: vendorDataType | null;
  setVendorData: {
    (data: null): void;
    (data: vendorDataType, expectedUserId: string): void;
  };
  isLoading: boolean;
  profileError: string;
  fetchUserData: (session: Session | null) => Promise<userType | null>;
  refreshRoles: () => Promise<readonly string[]>;
  logout: (destination?: "/" | "/(auth)/login") => Promise<void>;
};

export const AuthContext = createContext<AuthContextType>({
  session: null,
  roles: null,
  requiresPhoneVerification: false,
  requiresSignIn: false,
  user: null,
  vendorData: null,
  setVendorData: () => {},
  isLoading: true,
  profileError: "",
  fetchUserData: async () => null,
  refreshRoles: async () => [],
  logout: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [roles, setRoles] = useState<readonly string[] | null>(null);
  const [user, setUser] = useState<userType | null>(null);
  const [vendorData, setVendorData] = useState<vendorDataType | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [sessionResolved, setSessionResolved] = useState(false);
  const [requiresSignIn, setRequiresSignIn] = useState(false);
  const [profileError, setProfileError] = useState("");

  const mounted = useRef(false);
  const activeSession = useRef<Session | null>(null);
  const activeRoles = useRef<readonly string[] | null>(null);
  const authEventVersion = useRef(0);
  const profileRequestVersion = useRef(0);
  const loggingOut = useRef(false);
  const requiresPhoneVerification = needsSocialPhoneVerification(session);
  const canRefreshVerifiedSession = Boolean(
    requiresPhoneVerification && getVerifiedPhone(session?.user),
  );

  const setAccountRoles = useCallback((nextRoles: readonly string[] | null) => {
    activeRoles.current = nextRoles;
    setRoles(nextRoles);

    if (!nextRoles?.includes("vendor") || nextRoles.includes("admin")) {
      setVendorData(null);
    }
  }, []);

  const updateVendorData = useCallback(
    (data: vendorDataType | null, expectedUserId?: string) => {
      if (!mounted.current || loggingOut.current) return;

      if (
        data &&
        (!expectedUserId ||
          activeSession.current?.user.id !== expectedUserId ||
          !activeRoles.current?.includes("vendor") ||
          activeRoles.current.includes("admin"))
      ) {
        return;
      }

      setVendorData(data);
    },
    [],
  );

  const verifySession = useCallback(async (expectedSession: Session) => {
    const isActive = () =>
      mounted.current &&
      !loggingOut.current &&
      activeSession.current?.user.id === expectedSession.user.id;

    while (isActive()) {
      const current = activeSession.current;
      if (!current) return false;

      const wasVerified = await validateStoredSession(current);

      if (!isActive()) return false;
      if (current.access_token !== activeSession.current?.access_token)
        continue;
      if (wasVerified) return true;

      const { data, error } = await supabase.auth.getSession();

      if (!isActive()) return false;
      if (current.access_token !== activeSession.current?.access_token)
        continue;
      if (error && !isRejectedSession(error)) throw error;
      if (data.session && data.session.access_token !== current.access_token)
        return false;

      profileRequestVersion.current += 1;
      activeSession.current = null;
      setRequiresSignIn(true);
      setSession(null);
      setUser(null);
      setAccountRoles(null);
      setProfileError("");
      setIsLoading(false);
      if (data.session) {
        void supabase.auth.signOut({ scope: "local" }).catch(console.error);
      }

      return false;
    }

    return false;
  }, [setAccountRoles]);

  const refreshRoles = useCallback(async () => {
    const current = activeSession.current;

    if (!current || !(await verifySession(current))) return [];

    const userId = current.user.id;

    const { data, error } = await supabase.rpc("get_my_roles");

    if (
      !mounted.current ||
      activeSession.current?.user.id !== userId ||
      loggingOut.current
    ) {
      throw new Error("Your account session changed. Please try again.");
    }

    if (error) throw new Error(error.message);

    const currentRoles = data ?? [];

    setAccountRoles(currentRoles);

    return currentRoles;
  }, [setAccountRoles, verifySession]);

  const fetchUserData = useCallback(
    async (nextSession: Session | null) => {
      if (!mounted.current) return null;

      if (
        !nextSession ||
        loggingOut.current ||
        activeSession.current?.user.id !== nextSession.user.id
      ) {
        throw new Error("Your account session changed. Please try again.");
      }

      const userId = nextSession.user.id;
      const requestVersion = ++profileRequestVersion.current;

      try {
        if (!(await verifySession(nextSession))) return null;
      } catch (error) {
        if (
          mounted.current &&
          requestVersion === profileRequestVersion.current
        ) {
          setAccountRoles(null);
          setProfileError("Couldn't verify your session. Try again.");
        }

        throw error;
      }

      if (requestVersion !== profileRequestVersion.current) {
        throw new Error("Your account details changed. Please try again.");
      }

      const phonePending = needsSocialPhoneVerification(activeSession.current);

      if (phonePending && getVerifiedPhone(activeSession.current?.user)) {
        try {
          const { data, error } = await supabase.auth.refreshSession();

          if (error) throw error;

          if (
            data.session?.user.id !== userId ||
            needsSocialPhoneVerification(data.session)
          ) {
            throw new Error("Couldn't restore your account session.");
          }

          return null;
        } catch (error) {
          if (
            mounted.current &&
            requestVersion === profileRequestVersion.current &&
            !loggingOut.current
          ) {
            setProfileError(
              "Couldn't restore your account session. Try again.",
            );
          }

          throw error;
        }
      }

      const [roleResult, profileResult] = await Promise.all([
        supabase.rpc("get_my_roles"),
        phonePending ? null : supabase.rpc("get_my_profile"),
      ]);

      if (!mounted.current) return null;

      if (
        requestVersion !== profileRequestVersion.current ||
        activeSession.current?.user.id !== userId ||
        loggingOut.current
      ) {
        throw new Error("Your account details changed. Please try again.");
      }

      if (roleResult.error) {
        setAccountRoles(null);
        setProfileError("Couldn't check your account access. Try again.");
        throw new Error(roleResult.error.message);
      }

      setAccountRoles(roleResult.data ?? []);

      if (roleResult.data?.includes("admin")) {
        setUser(null);
        setProfileError("");
        setIsLoading(false);
        return null;
      }

      if (profileResult?.error) {
        setProfileError("Couldn't load your account details. Try again.");
        throw new Error(profileResult.error.message);
      }

      const data = profileResult?.data?.[0] ?? null;

      setProfileError("");

      if (!data) {
        setUser(null);
        setIsLoading(false);
        return null;
      }

      const profileImageUrl = data.profile_image_path
        ? supabase.storage.from("users").getPublicUrl(data.profile_image_path)
            .data.publicUrl
        : null;

      const nextUser = { ...data, profile_image_url: profileImageUrl };

      setUser(nextUser);
      setIsLoading(false);
      return nextUser;
    },
    [setAccountRoles, verifySession],
  );

  useEffect(() => {
    mounted.current = true;

    const applySession = (nextSession: Session | null) => {
      if (!mounted.current) return;

      const previousUserId = activeSession.current?.user.id;
      const nextUserId = nextSession?.user.id;
      const phoneAccessChanged =
        needsSocialPhoneVerification(activeSession.current) !==
        needsSocialPhoneVerification(nextSession);

      activeSession.current = nextSession;

      if (nextSession) setRequiresSignIn(false);
      else if (previousUserId && !loggingOut.current) setRequiresSignIn(true);

      if (previousUserId !== nextUserId || phoneAccessChanged) {
        profileRequestVersion.current += 1;
        setUser(null);
        setAccountRoles(null);
        setProfileError("");

        if (nextSession) setIsLoading(true);
      }

      setSession(nextSession);
      setSessionResolved(true);
    };
    const initialVersion = authEventVersion.current;

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (error) throw error;
        if (authEventVersion.current === initialVersion)
          applySession(data.session);
      })
      .catch((error: unknown) => {
        console.error(error);

        if (
          authEventVersion.current === initialVersion ||
          !activeSession.current
        ) {
          applySession(null);
          if (isRejectedSession(error)) setRequiresSignIn(true);
        }
      });

    const { data: subscription } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        authEventVersion.current += 1;
        applySession(nextSession);
      },
    );

    return () => {
      mounted.current = false;
      profileRequestVersion.current += 1;
      subscription.subscription.unsubscribe();
    };
  }, [setAccountRoles]);

  const sessionUserId = session?.user.id;

  useEffect(() => {
    if (!sessionResolved) return;

    const nextSession = activeSession.current;

    if (!nextSession) {
      setIsLoading(false);
      return;
    }

    let current = true;

    fetchUserData(nextSession)
      .catch((error: unknown) => {
        console.error(error);
      })
      .finally(() => {
        if (
          current &&
          mounted.current &&
          activeSession.current?.user.id === nextSession.user.id &&
          needsSocialPhoneVerification(activeSession.current) ===
            requiresPhoneVerification
        ) {
          setIsLoading(false);
        }
      });

    return () => {
      current = false;
    };
  }, [
    sessionUserId,
    sessionResolved,
    requiresPhoneVerification,
    canRefreshVerifiedSession,
    fetchUserData,
  ]);

  const logout: AuthContextType["logout"] = async (destination = "/") => {
    try {
      loggingOut.current = true;
      profileRequestVersion.current += 1;

      const { error } = needsSocialPhoneVerification(activeSession.current)
        ? await signOutWithPushCleanup(supabase, "mobile", { scope: "local" })
        : await signOutWithPushCleanup(supabase, "mobile");

      if (error) throw error;
      if (!mounted.current) return;

      activeSession.current = null;
      setRequiresSignIn(false);
      setSession(null);
      setUser(null);
      setAccountRoles(null);
      setProfileError("");

      if (router.canDismiss?.()) {
        router.dismissAll();
      }
      router.replace(destination);
    } catch (error: unknown) {
      console.error(error);
      throw error;
    } finally {
      loggingOut.current = false;

      if (mounted.current) setIsLoading(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        roles,
        requiresPhoneVerification,
        requiresSignIn,
        user,
        vendorData,
        setVendorData: updateVendorData,
        isLoading,
        profileError,
        fetchUserData,
        refreshRoles,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
