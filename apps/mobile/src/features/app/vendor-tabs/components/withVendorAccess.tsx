import type { ComponentType } from "react";
import { useRouter } from "expo-router";

import { VendorAccessError } from "@/src/features/app/vendor-tabs/components/VendorAccessError";
import { VendorPermission } from "@/src/features/app/vendor-tabs/components/VendorPermission";
import { useVendorAccess } from "@/src/features/app/vendor-tabs/useVendorAccess";
import { AuthScreenLoading } from "@/src/features/auth/components/AuthScreenLoading";
import { CONSUMER_HOME_ROUTE } from "@/src/features/auth/phoneAuth";

export function withVendorAccess(Screen: ComponentType) {
  return function VendorProtectedScreen() {
    const router = useRouter();
    const access = useVendorAccess();

    const returnToShopping = () => router.replace(CONSUMER_HOME_ROUTE);

    if (access.loading) return <AuthScreenLoading />;
    if (access.error) {
      return (
        <VendorAccessError
          message={access.error}
          onRetry={access.retry}
          onReturn={returnToShopping}
        />
      );
    }
    if (!access.hasAccess) return <VendorPermission onReturn={returnToShopping} />;

    return <Screen />;
  };
}
