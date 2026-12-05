import { useEffect, useRef, useState } from "react";
import { supabase } from "@/src/config/supabaseClient";
import { useNavigation, useRouter } from "expo-router";
import {
  switchAccountMode,
  type AccountModeNavigation,
} from "@/src/utils/switchAccountMode";
import { useAuth } from "@/src/hooks/useAuth";
import { useSnackbar } from "@/src/hooks/useSnackbar";

type LogoutSnapshot = {
  userName: string;
  hasApprovedVendorApplication: boolean;
};

export const useProfile = () => {
  const auth = useAuth();
  const snackbar = useSnackbar();
  const router = useRouter();
  const navigation = useNavigation<AccountModeNavigation>("/(app)");
  const mounted = useRef(false);
  const loggingOut = useRef(false);

  const [hasApprovedVendorApplication, setHasApprovedVendorApplication] =
    useState(false);
  const [loading, setLoading] = useState(true);
  const [logoutSnapshot, setLogoutSnapshot] = useState<LogoutSnapshot | null>(
    null,
  );

  const userName =
    `${auth.user?.first_name || ""} ${auth.user?.last_name || ""}`.trim();
  const sessionUserId = auth.session?.user.id;

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (loggingOut.current) return;

    let current = true;

    const checkVendorApplication = async () => {
      setLoading(true);

      try {
        if (!sessionUserId) {
          if (current) setHasApprovedVendorApplication(false);
          return;
        }

        const { data, error } = await supabase
          .from("vendor_applications")
          .select("status")
          .eq("user_id", sessionUserId)
          .maybeSingle();

        if (error) throw new Error(error.message);

        if (current)
          setHasApprovedVendorApplication(data?.status === "approved");
      } catch (error) {
        console.error(error);
        if (current) setHasApprovedVendorApplication(false);
      } finally {
        if (current) setLoading(false);
      }
    };

    checkVendorApplication();

    return () => {
      current = false;
    };
  }, [sessionUserId]);

  const onPressCart = () => {
    if (!loggingOut.current) router.push("/(app)/cart");
  };

  const onPressViewProfile = () => {
    if (!loggingOut.current) router.push("/(app)/profile-details");
  };

  const onPressMyAddress = () => {
    // Navigate to address screen later
  };

  const onPressBecomeVendor = () => {
    if (!loggingOut.current) {
      router.push("/(app)/vendor-application/vendor-application");
    }
  };

  const onPressVendorDashboard = () => {
    if (!loggingOut.current) switchAccountMode(navigation, "vendor");
  };

  const onPressLogout = async () => {
    if (loggingOut.current) return;

    loggingOut.current = true;
    setLogoutSnapshot({ userName, hasApprovedVendorApplication });

    try {
      await auth.logout();
    } catch {
      if (mounted.current) {
        loggingOut.current = false;
        setLogoutSnapshot(null);
        snackbar.showSnackbar("Couldn't log out. Please try again.");
      }
    }
  };

  return {
    userName: logoutSnapshot?.userName ?? userName,
    hasApprovedVendorApplication:
      logoutSnapshot?.hasApprovedVendorApplication ??
      hasApprovedVendorApplication,
    loading: logoutSnapshot ? false : auth.isLoading || loading,
    loggingOut: logoutSnapshot !== null,
    onPressCart,
    onPressViewProfile,
    onPressMyAddress,
    onPressBecomeVendor,
    onPressVendorDashboard,
    onPressLogout,
  };
};
