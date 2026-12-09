import React, {
  createContext,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { supabase } from "@/src/config/supabaseClient";
import { Session } from "@supabase/supabase-js";
import { router } from "expo-router";
import { getVerifiedPhone } from "@/src/features/auth/phoneAuth";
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
  requiresPhoneVerification: boolean;
  user: userType | null;
  vendorData: vendorDataType | null;
  setVendorData: React.Dispatch<React.SetStateAction<vendorDataType | null>>;
  isLoading: boolean;
  profileError: string;
  fetchUserData: (session: Session | null) => Promise<userType | null>;
  logout: () => Promise<void>;
};

export const AuthContext = createContext<AuthContextType>({
  session: null,
  requiresPhoneVerification: false,
  user: null,
  vendorData: null,
  setVendorData: () => {},
  isLoading: true,
  profileError: "",
  fetchUserData: async () => null,
  logout: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<userType | null>(null);
  const [vendorData, setVendorData] = useState<vendorDataType | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [sessionResolved, setSessionResolved] = useState(false);
  const [profileError, setProfileError] = useState("");

  const mounted = useRef(false);
  const activeSession = useRef<Session | null>(null);
  const authEventVersion = useRef(0);
  const profileRequestVersion = useRef(0);
  const loggingOut = useRef(false);
  const requiresPhoneVerification = needsSocialPhoneVerification(session);
  const canRefreshVerifiedSession = Boolean(
    requiresPhoneVerification && getVerifiedPhone(session?.user),
  );

  const fetchUserData = useCallback(async (nextSession: Session | null) => {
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

    if (needsSocialPhoneVerification(nextSession)) {
      if (!getVerifiedPhone(nextSession.user)) {
        throw new Error("Verify your mobile number to continue.");
      }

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
          setProfileError("Couldn't restore your account session. Try again.");
        }

        throw error;
      }
    }

    const { data, error } = await supabase
      .from("users")
      .select()
      .eq("user_id", userId)
      .maybeSingle();

    if (!mounted.current) return null;

    if (
      requestVersion !== profileRequestVersion.current ||
      activeSession.current?.user.id !== userId ||
      loggingOut.current
    ) {
      throw new Error("Your account details changed. Please try again.");
    }

    if (error) {
      setProfileError("Couldn't load your account details. Try again.");
      throw new Error(error.message);
    }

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
  }, []);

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

      if (previousUserId !== nextUserId || phoneAccessChanged) {
        profileRequestVersion.current += 1;
        setUser(null);
        setVendorData(null);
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

        if (authEventVersion.current === initialVersion) applySession(null);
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
  }, []);

  const sessionUserId = session?.user.id;

  useEffect(() => {
    if (!sessionResolved) return;

    const nextSession = activeSession.current;

    if (
      !nextSession ||
      (requiresPhoneVerification && !canRefreshVerifiedSession)
    ) {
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

  const logout = async () => {
    try {
      loggingOut.current = true;
      profileRequestVersion.current += 1;

      const { error } = needsSocialPhoneVerification(activeSession.current)
        ? await supabase.auth.signOut({ scope: "local" })
        : await supabase.auth.signOut();

      if (error) throw error;
      if (!mounted.current) return;

      activeSession.current = null;
      setSession(null);
      setUser(null);
      setVendorData(null);
      setProfileError("");

      if (router.canDismiss?.()) {
        router.dismissAll();
      }
      router.replace("/");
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
        requiresPhoneVerification,
        user,
        vendorData,
        setVendorData,
        isLoading,
        profileError,
        fetchUserData,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
