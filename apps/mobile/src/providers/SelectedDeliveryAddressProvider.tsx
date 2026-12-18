import React, {
  createContext,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { supabase } from "@/src/config/supabaseClient";
import {
  checkoutAddressColumns,
  type CheckoutAddress,
} from "@/src/features/app/checkout/address";
import {
  clearSelectedAddressId,
  readSelectedAddressId,
  saveSelectedAddressId,
} from "@/src/features/app/addresses/selectedAddressStorage";
import { useAuth } from "@/src/hooks/useAuth";

type SelectedDeliveryAddressContextValue = {
  selectedAddress: CheckoutAddress | null;
  selectedAddressId: number | null;
  isLoading: boolean;
  error: string;
  refreshAddress: () => Promise<CheckoutAddress | null>;
  selectAddress: (address: CheckoutAddress) => void;
};

export const SelectedDeliveryAddressContext =
  createContext<SelectedDeliveryAddressContextValue | null>(null);

export const SelectedDeliveryAddressProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const auth = useAuth();
  const userId = auth.session?.user.id ?? null;

  const [selectedAddress, setSelectedAddress] =
    useState<CheckoutAddress | null>(null);
  const [selectionOwnerId, setSelectionOwnerId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(Boolean(userId));
  const [error, setError] = useState("");

  const currentUserId = useRef<string | null>(null);
  const explicitAddressId = useRef<number | null>(null);
  const requestVersion = useRef(0);
  const storageWrite = useRef<Promise<void>>(Promise.resolve());

  const queueStorageWrite = useCallback((operation: () => Promise<void>) => {
    storageWrite.current = storageWrite.current
      .catch(() => {})
      .then(operation)
      .catch(() => {});

    return storageWrite.current;
  }, []);

  const refreshAddress = useCallback(async () => {
    const activeUserId = currentUserId.current;

    if (!activeUserId) return null;

    const version = ++requestVersion.current;

    try {
      let address: CheckoutAddress | null = null;

      if (explicitAddressId.current) {
        const selectedResult = await supabase
          .from("addresses")
          .select(checkoutAddressColumns)
          .eq("owner_type", "user")
          .eq("owner_id", activeUserId)
          .eq("id", explicitAddressId.current)
          .maybeSingle();

        if (selectedResult.error) throw selectedResult.error;

        address = selectedResult.data as unknown as CheckoutAddress | null;

        if (!address) {
          if (
            currentUserId.current !== activeUserId ||
            requestVersion.current !== version
          ) {
            return null;
          }

          explicitAddressId.current = null;
          await queueStorageWrite(() => clearSelectedAddressId(activeUserId));

          if (
            currentUserId.current !== activeUserId ||
            requestVersion.current !== version
          ) {
            return null;
          }
        }
      }

      if (!address) {
        const defaultResult = await supabase
          .from("addresses")
          .select(checkoutAddressColumns)
          .eq("owner_type", "user")
          .eq("owner_id", activeUserId)
          .eq("is_default", true)
          .order("created_at", { ascending: true })
          .order("id", { ascending: true })
          .limit(1)
          .maybeSingle();

        if (defaultResult.error) throw defaultResult.error;

        address = defaultResult.data as unknown as CheckoutAddress | null;
      }

      if (!address) {
        const firstResult = await supabase
          .from("addresses")
          .select(checkoutAddressColumns)
          .eq("owner_type", "user")
          .eq("owner_id", activeUserId)
          .order("created_at", { ascending: true })
          .order("id", { ascending: true })
          .limit(1)
          .maybeSingle();

        if (firstResult.error) throw firstResult.error;

        address = firstResult.data as unknown as CheckoutAddress | null;
      }

      if (
        currentUserId.current !== activeUserId ||
        requestVersion.current !== version
      ) {
        return null;
      }

      setSelectedAddress(address);
      setSelectionOwnerId(activeUserId);
      setError("");
      return address;
    } catch {
      if (
        currentUserId.current === activeUserId &&
        requestVersion.current === version
      ) {
        setError("Delivery address could not be loaded.");
      }

      throw new Error("Delivery address could not be loaded.");
    } finally {
      if (
        currentUserId.current === activeUserId &&
        requestVersion.current === version
      ) {
        setIsLoading(false);
      }
    }
  }, [queueStorageWrite]);

  useEffect(() => {
    const previousUserId = currentUserId.current;

    if (previousUserId === userId) return;

    requestVersion.current += 1;
    currentUserId.current = userId;
    explicitAddressId.current = null;
    setSelectedAddress(null);
    setSelectionOwnerId(null);
    setError("");
    setIsLoading(Boolean(userId));

    if (!userId) return;

    let active = true;

    const initialVersion = requestVersion.current;

    readSelectedAddressId(userId)
      .then((addressId) => {
        if (
          !active ||
          currentUserId.current !== userId ||
          requestVersion.current !== initialVersion
        ) {
          return;
        }

        explicitAddressId.current = addressId;
      })
      .catch(() => {})
      .finally(() => {
        if (active && currentUserId.current === userId) {
          void refreshAddress().catch(() => {});
        }
      });

    return () => {
      active = false;
    };
  }, [userId, refreshAddress]);

  const selectAddress = useCallback(
    (address: CheckoutAddress) => {
      const activeUserId = currentUserId.current;

      if (!activeUserId) return;

      requestVersion.current += 1;
      explicitAddressId.current = address.id;
      setSelectedAddress(address);
      setSelectionOwnerId(activeUserId);
      setError("");
      setIsLoading(false);
      void queueStorageWrite(() =>
        saveSelectedAddressId(activeUserId, address.id),
      );
    },
    [queueStorageWrite],
  );

  return (
    <SelectedDeliveryAddressContext.Provider
      value={{
        selectedAddress: selectionOwnerId === userId ? selectedAddress : null,
        selectedAddressId:
          selectionOwnerId === userId ? (selectedAddress?.id ?? null) : null,
        isLoading:
          isLoading || (Boolean(userId) && currentUserId.current !== userId),
        error,
        refreshAddress,
        selectAddress,
      }}
    >
      {children}
    </SelectedDeliveryAddressContext.Provider>
  );
};
