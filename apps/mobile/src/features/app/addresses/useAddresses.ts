import { router, useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";

import { supabase } from "@/src/config/supabaseClient";
import type { SavedAddress } from "@/src/features/app/addresses/types";
import { checkoutAddressColumns } from "@/src/features/app/checkout/address";
import { useAuth } from "@/src/hooks/useAuth";

const pageSize = 10;

export const useAddresses = () => {
  const auth = useAuth();
  const userId = auth.session?.user.id ?? null;

  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [loadedUserId, setLoadedUserId] = useState<string | null | undefined>();
  const [limit, setLimit] = useState(pageSize);
  const [hasMore, setHasMore] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [deletionTarget, setDeletionTarget] = useState<SavedAddress | null>(
    null,
  );

  const navigationLock = useRef(false);
  const currentOwnerId = useRef<string | null | undefined>(undefined);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      navigationLock.current = false;
      if (auth.isLoading) return;

      if (currentOwnerId.current !== userId) {
        currentOwnerId.current = userId;
        setAddresses([]);
        setDeletionTarget(null);
      }

      if (!userId) {
        setAddresses([]);
        setLoadedUserId(null);
        return;
      }

      setFetching(true);
      setError("");

      const load = async () => {
        try {
          const result = await supabase
            .from("addresses")
            .select(`${checkoutAddressColumns}, address_type_id`)
            .eq("owner_type", "user")
            .eq("owner_id", userId)
            .order("is_default", { ascending: false })
            .order("id", { ascending: false })
            .limit(limit + 1)
            .overrideTypes<SavedAddress[], { merge: false }>();

          if (!active) return;
          if (result.error) throw result.error;

          setAddresses((result.data ?? []).slice(0, limit));
          setHasMore((result.data?.length ?? 0) > limit);
        } catch {
          if (active)
            setError("Your addresses could not be loaded. Try again.");
        } finally {
          if (active) {
            setLoadedUserId(userId);
            setFetching(false);
          }
        }
      };

      void load();

      return () => {
        active = false;
      };
    }, [auth.isLoading, userId, limit, attempt]),
  );

  const handleAdd = () => {
    if (navigationLock.current) return;
    navigationLock.current = true;

    if (!userId) router.push("/(auth)/login");
    else router.push("/(app)/addresses/add");
  };

  const handleEdit = (addressId: number) => {
    if (navigationLock.current) return;
    navigationLock.current = true;

    router.push({
      pathname: "/(app)/addresses/edit/[addressId]",
      params: { addressId: String(addressId) },
    });
  };

  return {
    userId,
    addresses: loadedUserId === userId ? addresses : [],
    loading: auth.isLoading || loadedUserId !== userId,
    fetching,
    error,
    hasMore,
    deletionTarget,
    handleAdd,
    handleEdit,
    handleBack: () => {
      if (router.canGoBack()) router.back();
      else router.replace("/(app)/(consumer-tabs)/profile");
    },
    loadMore: () => {
      if (!fetching) setLimit((current) => current + pageSize);
    },
    retry: () => setAttempt((current) => current + 1),
    requestDeletion: setDeletionTarget,
    cancelDeletion: () => setDeletionTarget(null),
    handleDeleted: (addressId: number) => {
      setAddresses((current) =>
        current.filter((address) => address.id !== addressId),
      );
      setDeletionTarget(null);
    },
  };
};
