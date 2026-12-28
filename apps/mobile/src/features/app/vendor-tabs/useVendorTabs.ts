import { useCallback } from "react";
import { useNavigation } from "expo-router";

import { useVendorAccess } from "@/src/features/app/vendor-tabs/useVendorAccess";
import { useVendorApprovalSnackbar } from "@/src/features/app/vendor-tabs/useVendorApprovalSnackbar";
import { useAuth } from "@/src/hooks/useAuth";
import {
  switchAccountMode,
  type AccountModeNavigation,
} from "@/src/utils/switchAccountMode";

export const useVendorTabs = () => {
  const auth = useAuth();
  const navigation = useNavigation<AccountModeNavigation>("/(app)");
  const access = useVendorAccess();
  const userId = auth.session?.user.id;

  useVendorApprovalSnackbar(
    access.hasAccess && !access.loading ? userId : undefined,
  );

  const handleSwitchToConsumer = useCallback(() => {
    if (switchAccountMode(navigation, "consumer")) {
      auth.setVendorData(null);
    }
  }, [navigation, auth.setVendorData]);

  return {
    ...access,
    handleSwitchToConsumer,
  };
};
