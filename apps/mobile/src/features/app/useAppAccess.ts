import { useSegments } from "expo-router";
import { hasCompleteProfile } from "@/src/features/auth/phoneAuth";
import { useAuth } from "@/src/hooks/useAuth";

export function useAppAccess() {
  const auth = useAuth();
  const [, section, screen] = useSegments();

  const isVendorRoute =
    section === "(vendor-tabs)" ||
    section === "vendor-products" ||
    (section === "products" && screen === "add-products") ||
    (section === "orders" &&
      (screen === "vendor-orders" || screen === "vendor-details"));
  const canUseApp =
    (isVendorRoute || auth.roles?.includes("consumer")) &&
    !auth.roles?.includes("admin") &&
    hasCompleteProfile(auth.user);

  return {
    loading: auth.isLoading,
    requiresSignIn: auth.requiresSignIn || (!auth.session && isVendorRoute),
    returnToEntry: Boolean(
      auth.session &&
      (!canUseApp || auth.requiresPhoneVerification || auth.profileError),
    ),
  };
}
