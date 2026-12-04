import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/src/config/supabaseClient";
import { useNavigation, useRouter } from "expo-router";
import { switchAccountMode, type AccountModeNavigation } from "@/src/utils/switchAccountMode";

import { useAuth } from "@/src/hooks/useAuth";

export const useProfile = () => {
    const { session, user, logout, isLoading: authLoading } = useAuth();

    const router = useRouter();
    const navigation = useNavigation<AccountModeNavigation>("/(app)");

    const [hasApprovedVendorApplication, setHasApprovedVendorApplication] =
        useState(false);
    const [loading, setLoading] = useState(true);

    const userName = useMemo(() => {
        return `${user?.first_name || ""} ${user?.last_name || ""}`;
    }, [user]);

    useEffect(() => {
        const checkVendorApplication = async () => {
            setLoading(true);

            try {
                const userId = session?.user.id;

                if (!userId) {
                    setHasApprovedVendorApplication(false);
                    return;
                }

                const { data, error } = await supabase
                    .from("vendor_applications")
                    .select("status")
                    .eq("user_id", userId)
                    .maybeSingle();

                if (error) throw new Error(error.message);

                setHasApprovedVendorApplication(
                    data?.status === "approved",
                );
            } catch (error) {
                console.error(error);
                setHasApprovedVendorApplication(false);
            } finally {
                setLoading(false);
            }
        };

        checkVendorApplication();
    }, [session?.user?.id, user]);

    const onPressCart = () => {
        router.push("/(app)/cart");
    };

    const onPressViewProfile = () => {
        router.push("/(app)/profile-details");
    };

    const onPressMyAddress = () => {
        // Navigate to address screen later
    };

    const onPressBecomeVendor = async () => {
        router.push("/(app)/vendor-application/vendor-application");
    };

    const onPressVendorDashboard = async () => {
        switchAccountMode(navigation, "vendor");
    };

    const onPressLogout = async () => {
        logout();
    };

    return {
        userName,
        hasApprovedVendorApplication,
        loading: authLoading || loading,
        onPressCart,
        onPressViewProfile,
        onPressMyAddress,
        onPressBecomeVendor,
        onPressVendorDashboard,
        onPressLogout,
    };
};
