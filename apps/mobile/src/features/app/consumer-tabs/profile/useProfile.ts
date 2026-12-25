import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/src/config/supabaseClient";
import { useNavigation, useRouter } from "expo-router";
import {
  switchAccountMode,
  type AccountModeNavigation,
} from "@/src/utils/switchAccountMode";
import { useAuth } from "@/src/hooks/useAuth";
import { useRefreshOnFocus } from "@/src/hooks/useRefreshOnFocus";
import { useSnackbar } from "@/src/hooks/useSnackbar";

type LogoutSnapshot = {
  userName: string;
  hasApprovedVendorApplication: boolean;
};

type VendorApproval = { userId: string; approved: boolean };

export const useProfile = () => {
  const auth = useAuth();
  const snackbar = useSnackbar();
  const router = useRouter();
  const navigation = useNavigation<AccountModeNavigation>("/(app)");
  const mounted = useRef(false);
  const loggingOut = useRef(false);

  const [vendorApproval, setVendorApproval] = useState<VendorApproval | null>(
    null,
  );
  const [logoutSnapshot, setLogoutSnapshot] = useState<LogoutSnapshot | null>(
    null,
  );
  const [logoutConfirmationOpen, setLogoutConfirmationOpen] = useState(false);

  const userName =
    `${auth.user?.first_name || ""} ${auth.user?.last_name || ""}`.trim();
  const sessionUserId = auth.session?.user.id;
  const hasLoadedVendorApproval = vendorApproval?.userId === sessionUserId;
  const hasApprovedVendorApplication =
    hasLoadedVendorApproval && vendorApproval?.approved === true;

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);

  useRefreshOnFocus(
    useCallback(
      async (isCurrent) => {
        if (!sessionUserId || loggingOut.current) return;

        try {
          const { data, error } = await supabase
            .from("vendor_applications")
            .select("id")
            .eq("user_id", sessionUserId)
            .eq("status", "approved")
            .limit(1)
            .maybeSingle();

          if (error) throw new Error(error.message);

          if (isCurrent() && !loggingOut.current) {
            setVendorApproval({
              userId: sessionUserId,
              approved: Boolean(data),
            });
          }
        } catch (error) {
          console.error(error);

          if (isCurrent() && !loggingOut.current) {
            setVendorApproval((previous) =>
              previous?.userId === sessionUserId
                ? previous
                : { userId: sessionUserId, approved: false },
            );
          }
        }
      },
      [sessionUserId],
    ),
  );

  const onPressBasket = () => {
    if (!loggingOut.current) router.push("/(app)/basket");
  };

  const onPressViewProfile = () => {
    if (!loggingOut.current) router.push("/(app)/profile-details");
  };

  const onPressMyAddress = () => {
    if (!loggingOut.current) router.push("/(app)/addresses");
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
    setLogoutConfirmationOpen(false);
    setLogoutSnapshot({ userName, hasApprovedVendorApplication });

    try {
      await auth.logout();
      snackbar.showSnackbarOnConsumerEntry("You’re logged out.");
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
    loading: logoutSnapshot
      ? false
      : auth.isLoading || Boolean(sessionUserId && !hasLoadedVendorApproval),
    loggingOut: logoutSnapshot !== null,
    logoutConfirmationOpen,
    openLogoutConfirmation: () => {
      if (!loggingOut.current) setLogoutConfirmationOpen(true);
    },
    closeLogoutConfirmation: () => setLogoutConfirmationOpen(false),
    onPressBasket,
    onPressViewProfile,
    onPressMyAddress,
    onPressBecomeVendor,
    onPressVendorDashboard,
    onPressLogout,
  };
};
