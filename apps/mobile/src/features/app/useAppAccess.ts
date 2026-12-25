import { useEffect, useState } from "react";
import { useRouter, useSegments } from "expo-router";
import {
  CONSUMER_HOME_ROUTE,
  hasCompleteProfile,
} from "@/src/features/auth/phoneAuth";
import { useAuth } from "@/src/hooks/useAuth";

type VendorAccess = {
  requestKey: string;
  allowed: boolean;
  error: string;
};

export function useAppAccess() {
  const auth = useAuth();
  const router = useRouter();
  const [, section, screen] = useSegments();

  const [vendorAccess, setVendorAccess] = useState<VendorAccess>();
  const [attempt, setAttempt] = useState(0);

  const accountId = auth.session?.user.id;
  const canUseConsumerApp = Boolean(
    auth.roles?.includes("consumer") &&
    !auth.roles.includes("admin") &&
    hasCompleteProfile(auth.user),
  );
  const isVendorOperation =
    section === "vendor-products" ||
    (section === "products" && screen === "add-products") ||
    (section === "orders" &&
      (screen === "vendor-orders" || screen === "vendor-details"));
  const vendorRequestKey =
    isVendorOperation && accountId && canUseConsumerApp && !auth.isLoading
      ? `${accountId}:${section}:${screen}:${attempt}`
      : null;
  const confirmedVendorAccess =
    vendorAccess?.requestKey === vendorRequestKey ? vendorAccess : undefined;

  useEffect(() => {
    if (!vendorRequestKey) {
      setVendorAccess(undefined);
      return;
    }

    let active = true;

    auth.refreshRoles().then(
      (roles) => {
        if (active) {
          setVendorAccess({
            requestKey: vendorRequestKey,
            allowed: roles.includes("vendor") && !roles.includes("admin"),
            error: "",
          });
        }
      },
      () => {
        if (active) {
          setVendorAccess({
            requestKey: vendorRequestKey,
            allowed: false,
            error: "Your store access couldn't be verified. Try again.",
          });
        }
      },
    );

    return () => {
      active = false;
    };
  }, [auth.refreshRoles, vendorRequestKey]);

  return {
    loading:
      auth.isLoading || Boolean(vendorRequestKey && !confirmedVendorAccess),
    requiresSignIn:
      auth.requiresSignIn ||
      (!accountId && (isVendorOperation || section === "(vendor-tabs)")),
    returnToEntry: Boolean(
      auth.session &&
      (!canUseConsumerApp ||
        auth.requiresPhoneVerification ||
        auth.profileError),
    ),
    vendorDenied: isVendorOperation && confirmedVendorAccess?.allowed === false,
    vendorError: confirmedVendorAccess?.error,
    retryVendorAccess: () => setAttempt((current) => current + 1),
    returnToShopping: () => router.replace(CONSUMER_HOME_ROUTE),
  };
}
