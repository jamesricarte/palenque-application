import type { ComponentType } from "react";
import { useRouter } from "expo-router";

import { VendorAccessError } from "@/src/features/app/vendor-tabs/components/VendorAccessError";
import { VendorPermission } from "@/src/features/app/vendor-tabs/components/VendorPermission";
import { useVendorAccess } from "@/src/features/app/vendor-tabs/useVendorAccess";
import { CONSUMER_HOME_ROUTE } from "@/src/features/auth/phoneAuth";

export type VendorAccessScreenProps = {
  accessLoading?: boolean;
};

export function withVendorAccess(Screen: ComponentType<VendorAccessScreenProps>) {
  return function VendorProtectedScreen() {
    const router = useRouter();
    const access = useVendorAccess();

    const returnToShopping = () => router.replace(CONSUMER_HOME_ROUTE);

    if (!access.loading && access.error) {
      return (
        <VendorAccessError
          message={access.error}
          onRetry={access.retry}
          onReturn={returnToShopping}
        />
      );
    }
    if (!access.loading && !access.hasAccess) {
      return <VendorPermission onReturn={returnToShopping} />;
    }

    return <Screen accessLoading={access.loading} />;
  };
}
