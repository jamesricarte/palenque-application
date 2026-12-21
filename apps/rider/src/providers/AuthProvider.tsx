import React, {
  createContext,
  PropsWithChildren,
  useEffect,
  useState,
} from "react";
import { AppState } from "react-native";
import type { Session } from "@supabase/supabase-js";
import { riderApi } from "@/src/config/riderApi";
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
  serviceArea: "Not provided",
};

const AuthContext = createContext({
  session: null as Session | null,
  loading: true,
  enrolled: false,
  profileError: "",
  rider: emptyRider,
  refreshProfile: async () => {},
});

export const AuthProvider = ({ children }: PropsWithChildren) => {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [enrolled, setEnrolled] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [rider, setRider] = useState(emptyRider);

  const refreshProfile = async () => {
    const current = (await supabase.auth.getSession()).data.session;
    if (!current) {
      setProfileError("");
      setRider(emptyRider);
      setEnrolled(false);
      return;
    }
    const accountId = current.user.id;
    const result = await supabase.rpc("get_my_profile");
    const profile = Array.isArray(result.data) ? result.data[0] : result.data;

    if ((await supabase.auth.getSession()).data.session?.user.id !== accountId)
      return;
    if (result.error) {
      setProfileError(result.error.message);
      return;
    }

    let membership: { data: Record<string, any> | null } = { data: null };
    try {
      membership.data = (await riderApi("list", { limit: 1 })).rider;
    } catch (failure) {
      if ((await supabase.auth.getSession()).data.session?.user.id !== accountId)
        return;

      if ((failure as { status?: number }).status !== 403) {
        setProfileError(
          failure instanceof Error
            ? failure.message
            : "Unable to load rider profile.",
        );
        return;
      }
      membership.data = null;
    }
    if ((await supabase.auth.getSession()).data.session?.user.id !== accountId)
      return;
    setProfileError("");
    setEnrolled(Boolean(membership.data));
    setRider({
      ...emptyRider,
      id: current.user.id,
      vehicle: membership.data?.vehicle || "Not provided",
      plateNumber: membership.data?.plate_number || "Not provided",
      serviceArea: membership.data?.service_area || "Not provided",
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
    });
  };

  useEffect(() => {
    let active = true;
    let hydratedAccount: string | undefined;
    let hydrationVersion = 0;
    const hydrate = async (next: Session | null) => {
      const requestId = ++hydrationVersion;
      const current = (await supabase.auth.getSession()).data.session;

      if (
        !active ||
        requestId !== hydrationVersion ||
        current?.user.id !== next?.user.id
      ) return;
      if (next?.user.id !== hydratedAccount) {
        setLoading(true);
        setRider(emptyRider);
        setEnrolled(false);
      }
      hydratedAccount = next?.user.id;
      setSession(next);
      await refreshProfile();
      if (active && requestId === hydrationVersion) setLoading(false);
    };
    void supabase.auth.getSession().then(({ data }) => hydrate(data.session));
    const subscription = supabase.auth.onAuthStateChange((_event, next) => {
      setTimeout(() => {
        void hydrate(next);
      }, 0);
    });
    const state = AppState.addEventListener("change", (next) => {
      if (next === "active") supabase.auth.startAutoRefresh();
      else supabase.auth.stopAutoRefresh();
    });

    return () => {
      active = false;
      subscription.data.subscription.unsubscribe();
      state.remove();
    };
  }, []);

  return (
    <AuthContext.Provider
      value={{
        session,
        loading,
        enrolled,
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
