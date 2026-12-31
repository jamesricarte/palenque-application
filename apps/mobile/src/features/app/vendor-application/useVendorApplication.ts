import { useCallback, useState } from "react";
import type { ApplicationStatus } from "@palenque/shared-types";
import { router, useLocalSearchParams } from "expo-router";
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
  requestedApplicationId: string | undefined;
  application: ExistingApplication | null;
  error: boolean;
};

export const useVendorApplication = () => {
  const auth = useAuth();
  const params = useLocalSearchParams<{ applicationId?: string | string[] }>();
  const userId = auth.session?.user.id;
  const requestedApplicationId = Array.isArray(params.applicationId)
    ? ""
    : params.applicationId;

  const [result, setResult] = useState<ApplicationResult | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  useRefreshOnFocus(
    useCallback(
      async (isCurrent) => {
        if (!userId) return;

        const exactApplicationRequested = requestedApplicationId !== undefined;
        const applicationId = Number(requestedApplicationId);

        if (
          exactApplicationRequested &&
          (!/^\d+$/.test(requestedApplicationId) ||
            !Number.isSafeInteger(applicationId) ||
            applicationId < 1)
        ) {
          if (isCurrent()) {
            setResult({
              userId,
              requestedApplicationId,
              application: null,
              error: false,
            });
          }
          return;
        }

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
          const active = exactApplicationRequested
            ? await applicationQuery()
                .eq("id", applicationId)
                .maybeSingle()
                .overrideTypes<ExistingApplication, { merge: false }>()
            : await mostRecent(
                applicationQuery()
                  .in("status", ["approved", "submitted"])
                  .order("status", { ascending: false }),
              );

          if (!isCurrent()) return;
          if (active.error) throw active.error;

          const response =
            exactApplicationRequested || active.data
              ? active
              : await mostRecent(applicationQuery().eq("status", "rejected"));

          if (response.error) throw response.error;

          if (isCurrent()) {
            setResult({
              userId,
              requestedApplicationId,
              application: response.data,
              error: false,
            });
          }
        } catch (error) {
          console.error(error);

          if (isCurrent()) {
            setResult((previous) =>
              previous?.userId === userId &&
              previous.requestedApplicationId === requestedApplicationId &&
              !previous.error
                ? previous
                : {
                    userId,
                    requestedApplicationId,
                    application: null,
                    error: true,
                  },
            );
          }
        }
      },
      [userId, requestedApplicationId, retryCount],
    ),
  );

  const currentResult =
    result &&
    result.userId === userId &&
    result.requestedApplicationId === requestedApplicationId
      ? result
      : null;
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
    requestedApplicationUnavailable:
      requestedApplicationId !== undefined && !existingApplication,
    retry,
  };
};
