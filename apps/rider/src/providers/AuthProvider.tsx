import React, {
  createContext,
  PropsWithChildren,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { AppState } from "react-native";
import type { Session } from "@supabase/supabase-js";
import {
  isRejectedAuthSession,
  riderApi,
  signOutRejectedSession,
  validateRiderSession,
} from "@/src/config/riderApi";
import { supabase } from "@/src/config/supabaseClient";

const emptyRider = {
  id: "",
  firstName: "",
  lastName: "",
  phoneNumber: "",
  rating: "",
  initials: "",
  vehicle: "Not provided",
  plateNumber: "Not provided",
  avatar: "",
  profileImagePath: null as string | null,
  serviceArea: "Not provided",
};

const AuthContext = createContext({
  session: null as Session | null,
  loading: true,
  enrolled: false,
  isAdmin: false,
  hasRiderRole: false,
  profileError: "",
  rider: emptyRider,
  refreshProfile: async () => {},
});

export const AuthProvider = ({ children }: PropsWithChildren) => {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [checkingProfile, setCheckingProfile] = useState(false);
  const [enrolled, setEnrolled] = useState(false);
  const [roles, setRoles] = useState<string[]>([]);
  const [profileError, setProfileError] = useState("");
  const [rider, setRider] = useState(emptyRider);
  const [profileSession, setProfileSession] = useState<Session | null>(null);

  const mounted = useRef(false);
  const activeSession = useRef<Session | null>(null);
  const profileRequestVersion = useRef(0);
  const restoreAvailability = useRef(false);

  const applySession = useCallback(
    (next: Session | null, freshSignIn = false) => {
      const accountChanged = activeSession.current?.user.id !== next?.user.id;

      activeSession.current = next;
      setSession(next);

      if (accountChanged || !next) {
        profileRequestVersion.current += 1;
        restoreAvailability.current = freshSignIn;
        setProfileSession(next);
        setRider(emptyRider);
        setEnrolled(false);
        setRoles([]);
        setProfileError("");
        setCheckingProfile(false);
        setLoading(Boolean(next));
      }
    },
    [],
  );

  const refreshProfile = useCallback(async (): Promise<void> => {
    const current = activeSession.current;

    if (!mounted.current || !current) return;

    const requestVersion = ++profileRequestVersion.current;
    const isCurrentRequest = () =>
      mounted.current && requestVersion === profileRequestVersion.current;

    setCheckingProfile(true);

    try {
      const stored = await supabase.auth.getSession();

      if (!isCurrentRequest()) return;
      if (stored.error && !isRejectedAuthSession(stored.error)) {
        throw new Error("Unable to verify your session. Please try again.");
      }

      const candidate = stored.data.session;

      if (!candidate) {
        if (activeSession.current?.access_token === current.access_token) {
          applySession(null);
        } else {
          await refreshProfile();
        }
        return;
      }

      if (candidate.user.id !== current.user.id) return;

      const valid = await validateRiderSession(candidate);

      if (!isCurrentRequest()) return;
      if (activeSession.current?.access_token !== candidate.access_token) {
        await refreshProfile();
        return;
      }

      if (!valid) {
        const cleared = await signOutRejectedSession(candidate);

        if (!isCurrentRequest()) return;
        if (
          cleared &&
          activeSession.current?.access_token === candidate.access_token
        ) {
          applySession(null);
        } else {
          await refreshProfile();
        }
        return;
      }

      const assignments = await supabase.rpc("get_my_roles");

      if (!isCurrentRequest()) return;
      if (activeSession.current?.access_token !== candidate.access_token) {
        await refreshProfile();
        return;
      }

      if (assignments.error) throw new Error(assignments.error.message);

      const roleNames: string[] = assignments.data ?? [];
      const isAdmin = roleNames.includes("admin");

      setRoles(roleNames);

      if (isAdmin) {
        setEnrolled(false);
        setRider(emptyRider);
        setProfileError("");
        return;
      }

      const [result, membership] = await Promise.all([
        supabase.rpc("get_my_profile"),
        roleNames.includes("rider")
          ? riderApi("list", { limit: 1 })
              .then((response) => response.rider)
              .catch((failure: { status?: number } | null) => {
                if (failure?.status === 403) return null;
                throw failure;
              })
          : null,
      ]);

      if (!isCurrentRequest()) return;
      if (result.error) throw new Error(result.error.message);

      if (restoreAvailability.current && membership?.online === false) {
        await riderApi("availability", { online: true });
        if (!isCurrentRequest()) return;
      }

      const profile = Array.isArray(result.data) ? result.data[0] : result.data;

      restoreAvailability.current = false;
      setProfileError("");
      setEnrolled(Boolean(membership));
      setRider({
        ...emptyRider,
        id: current.user.id,
        vehicle: membership?.vehicle || "Not provided",
        plateNumber: membership?.plate_number || "Not provided",
        serviceArea: membership?.service_area || "Not provided",
        firstName: profile?.first_name || "",
        lastName: profile?.last_name || "",
        phoneNumber: current.user.phone || "",
        initials:
          (profile?.first_name?.[0] || "") + (profile?.last_name?.[0] || ""),
        avatar: profile?.profile_image_path
          ? supabase.storage
              .from("users")
              .getPublicUrl(profile.profile_image_path).data.publicUrl
          : "",
        profileImagePath: profile?.profile_image_path ?? null,
      });
    } catch (failure) {
      if (isCurrentRequest()) {
        setEnrolled(false);
        setProfileError(
          failure instanceof Error
            ? failure.message
            : "Unable to load rider profile.",
        );
      }
    } finally {
      if (isCurrentRequest()) {
        setCheckingProfile(false);
        setLoading(false);
      }
    }
  }, [applySession]);

  useEffect(() => {
    mounted.current = true;
    let active = true;
    let authEventVersion = 0;

    void supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (active && authEventVersion === 0) {
          applySession(error ? null : data.session);
        }
      })
      .catch(() => {
        if (active && authEventVersion === 0) applySession(null);
      });

    const subscription = supabase.auth.onAuthStateChange((_event, next) => {
      if (!active) return;

      authEventVersion += 1;
      applySession(next, _event === "SIGNED_IN");
    });

    const state = AppState.addEventListener("change", (next) => {
      if (next === "active") {
        supabase.auth.startAutoRefresh();
        void refreshProfile();
      } else {
        supabase.auth.stopAutoRefresh();
      }
    });

    return () => {
      active = false;
      mounted.current = false;
      activeSession.current = null;
      profileRequestVersion.current += 1;
      subscription.data.subscription.unsubscribe();
      state.remove();
    };
  }, [applySession, refreshProfile]);

  useEffect(() => {
    if (profileSession) void refreshProfile();
  }, [profileSession, refreshProfile]);

  return (
    <AuthContext.Provider
      value={{
        session,
        loading: loading || (checkingProfile && !enrolled),
        enrolled,
        isAdmin: roles.includes("admin"),
        hasRiderRole: roles.includes("rider"),
        profileError,
        rider,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;
