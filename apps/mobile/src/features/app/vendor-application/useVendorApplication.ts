import { useCallback, useState } from "react";
import type { ApplicationStatus } from "@palenque/shared-types";
import { router } from "expo-router";
import VendorApplicationImage from "@/src/assets/VendorApplication.jpg";

import { useAuth } from "@/src/hooks/useAuth";
import { useRefreshOnFocus } from "@/src/hooks/useRefreshOnFocus";
import { supabase } from "@/src/config/supabaseClient";
import { vendorApplicationStatus } from "@/src/features/app/vendor-application/vendorApplicationStatus";

type ExistingApplication = {
  id: number;
  description: string | null;
  status: ApplicationStatus;
  rejected_reason: string | null;
  markets: { name: string } | null;
};

type ApplicationResult = {
  userId: string;
  application: ExistingApplication | null;
  error: boolean;
};

export const useVendorApplication = () => {
  const auth = useAuth();
  const userId = auth.session?.user.id;

  const [result, setResult] = useState<ApplicationResult | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  useRefreshOnFocus(
    useCallback(
      async (isCurrent) => {
        if (!userId) return;

        const applicationQuery = () =>
          supabase
            .from("vendor_applications")
            .select("id, description, status, rejected_reason, markets(name)")
            .eq("user_id", userId);

        const mostRecent = (query: ReturnType<typeof applicationQuery>) =>
          query
            .order("created_at", { ascending: false })
            .order("id", { ascending: false })
            .limit(1)
            .maybeSingle()
            .overrideTypes<ExistingApplication, { merge: false }>();

        try {
          const active = await mostRecent(
            applicationQuery()
              .in("status", ["approved", "submitted"])
              .order("status", { ascending: false }),
          );

          if (!isCurrent()) return;
          if (active.error) throw active.error;

          const response = active.data
            ? active
            : await mostRecent(applicationQuery().eq("status", "rejected"));

          if (response.error) throw response.error;

          if (isCurrent()) {
            setResult({ userId, application: response.data, error: false });
          }
        } catch (error) {
          console.error(error);

          if (isCurrent()) {
            setResult((previous) =>
              previous?.userId === userId && !previous.error
                ? previous
                : { userId, application: null, error: true },
            );
          }
        }
      },
      [userId, retryCount],
    ),
  );

  const currentResult = result?.userId === userId ? result : null;
  const existingApplication = currentResult?.application ?? null;
  const status = existingApplication
    ? vendorApplicationStatus[existingApplication.status]
    : null;

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/(app)/(consumer-tabs)/profile");
  };

  const handleStartApplication = () => {
    router.push("/(app)/vendor-application/vendor-application-form");
  };

  const retry = () => setRetryCount((previous) => previous + 1);

  return {
    heroImageSource: VendorApplicationImage,
    handleBack,
    handleStartApplication,
    existingApplication,
    status,
    loading: auth.isLoading || Boolean(userId && !currentResult),
    error: currentResult?.error ?? false,
    retry,
  };
};
