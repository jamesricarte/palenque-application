import { useCallback } from "react";
import { useRouter, type Href } from "expo-router";
import type { NotificationDestination } from "@palenque/native-notifications";

import { supabase } from "@/src/config/supabaseClient";

const accountTypes = new Set([
  "account_welcome",
  "account_password_changed",
  "account_password_reset_requested",
  "account_email_changed",
  "account_phone_changed",
]);
const vendorOrderTypes = new Set([
  "vendor_new_order",
  "vendor_delivery_assigned",
  "vendor_delivery_delivered",
]);

export function useNotificationDestination(
  userId: string | undefined,
  roles: readonly string[] | null,
) {
  const router = useRouter();

  return useCallback(
    async (notification: NotificationDestination) => {
      if (!userId || !roles?.includes(notification.audience)) return;

      const { audience, entity_id: id, type } = notification;
      const open = (path: Href) => () => router.push(path);

      if (audience === "consumer" && accountTypes.has(type)) {
        return open("/(app)/profile-details");
      }

      if (!id || !Number.isSafeInteger(id) || id < 1) return;

      if (audience === "consumer" && type === "order_status") {
        const { data, error } = await supabase
          .from("orders")
          .select("id")
          .eq("id", id)
          .eq("user_id", userId)
          .maybeSingle();

        if (error) throw error;
        if (data)
          return open({
            pathname: "/(app)/orders/[orderId]",
            params: { orderId: String(id) },
          });
      }

      if (audience === "consumer" && type === "vendor_application_status") {
        const { data, error } = await supabase
          .from("vendor_applications")
          .select("id")
          .eq("id", id)
          .eq("user_id", userId)
          .maybeSingle();

        if (error) throw error;
        if (data)
          return open({
            pathname: "/(app)/vendor-application/vendor-application",
            params: { applicationId: String(id) },
          });
      }

      if (audience === "vendor" && vendorOrderTypes.has(type)) {
        const { data: vendor, error: vendorError } = await supabase
          .from("vendors")
          .select("id")
          .eq("user_id", userId)
          .eq("vendor_status", "approved")
          .maybeSingle();

        if (vendorError) throw vendorError;
        if (!vendor) return;

        const { data, error } = await supabase
          .from("vendor_orders")
          .select("id")
          .eq("id", id)
          .eq("vendor_id", vendor.id)
          .maybeSingle();

        if (error) throw error;
        if (data)
          return open({
            pathname: "/(app)/(vendor-screens)/orders/vendor-details",
            params: { id: String(id) },
          });
      }
    },
    [roles, router, userId],
  );
}
