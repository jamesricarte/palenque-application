import { useEffect } from "react";
import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import { supabase } from "@/src/config/supabaseClient";
import { useSnackbar } from "@/src/hooks/useSnackbar";

const shownApprovals = new Map<string, string>();

export function useVendorApprovalSnackbar(accountId?: string) {
  const snackbar = useSnackbar();

  useEffect(() => {
    if (!accountId) return;

    const userId = accountId;
    let active = true;
    const key = `vendor-approval-shown-${accountId}`;

    async function showApproval() {
      const { data, error } = await supabase
        .from("vendor_applications")
        .select("id")
        .eq("user_id", userId)
        .eq("status", "approved")
        .order("id", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!active || error || !data) return;

      const approvalId = String(data.id);
      const storedApproval = await Promise.resolve()
        .then(() =>
          Platform.OS === "web"
            ? globalThis.localStorage?.getItem(key)
            : SecureStore.getItemAsync(key),
        )
        .catch(() => null);

      if (
        !active ||
        storedApproval === approvalId ||
        shownApprovals.get(key) === approvalId
      )
        return;

      shownApprovals.set(key, approvalId);
      snackbar.showSnackbar(
        "Your vendor application was approved. You’re registered as a vendor.",
      );

      if (Platform.OS === "web")
        globalThis.localStorage?.setItem(key, approvalId);
      else await SecureStore.setItemAsync(key, approvalId);
    }

    void showApproval().catch(console.error);

    return () => {
      active = false;
    };
  }, [accountId, snackbar.showSnackbar]);
}
