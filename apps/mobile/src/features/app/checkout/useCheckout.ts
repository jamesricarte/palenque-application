import * as Crypto from "expo-crypto";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { supabase } from "@/src/config/supabaseClient";
import {
  checkoutAddressColumns,
  type CheckoutAddress,
} from "@/src/features/app/checkout/address";
import {
  getOrderQuote,
  placeOrder,
  type OrderQuote,
  type OrderRequest,
} from "@/src/features/app/ordering/api";
import type { Fulfillment } from "@/src/features/app/ordering/pricing";
import { useAuth } from "@/src/hooks/useAuth";
import { useSelectedDeliveryAddress } from "@/src/hooks/useSelectedDeliveryAddress";

const addressPageSize = 8;

const positiveInteger = (value?: string | string[]) => {
  if (typeof value !== "string" || !/^\d+$/.test(value)) return 0;

  const number = Number(value);

  return Number.isSafeInteger(number) && number > 0 ? number : 0;
};

export const useCheckout = () => {
  const params = useLocalSearchParams<{
    vendorId?: string;
    fulfillment?: string;
    productId?: string;
    quantity?: string;
    portionGrams?: string;
  }>();
  const { session, isLoading: isAuthLoading } = useAuth();
  const deliveryAddress = useSelectedDeliveryAddress();
  const userId = session?.user.id;
  const { vendorId, fulfillment, productId, quantity, portionGrams } = params;

  const [directFulfillment, setDirectFulfillment] = useState<Fulfillment>();
  const [quote, setQuote] = useState<OrderQuote | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(true);
  const [quoteError, setQuoteError] = useState("");
  const [quoteAttempt, setQuoteAttempt] = useState(0);
  const [addresses, setAddresses] = useState<CheckoutAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(
    null,
  );
  const [addressLoading, setAddressLoading] = useState(true);
  const [addressError, setAddressError] = useState("");
  const [addressAttempt, setAddressAttempt] = useState(0);
  const [addressLimit, setAddressLimit] = useState(addressPageSize);
  const [hasMoreAddresses, setHasMoreAddresses] = useState(false);
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [orderError, setOrderError] = useState("");

  const checkoutKey = useRef<string | null>(null);
  const placing = useRef(false);

  const request = useMemo<OrderRequest | null>(() => {
    const parsedVendorId = positiveInteger(vendorId);

    if (
      !parsedVendorId ||
      (fulfillment !== "pickup" && fulfillment !== "delivery")
    ) {
      return null;
    }

    if (
      productId === undefined &&
      quantity === undefined &&
      portionGrams === undefined
    ) {
      return { vendorId: parsedVendorId, fulfillment };
    }

    const parsedProductId = positiveInteger(productId);
    const parsedQuantity = positiveInteger(quantity);
    const parsedPortion =
      portionGrams === "0" ? 0 : positiveInteger(portionGrams);

    if (
      !parsedProductId ||
      !parsedQuantity ||
      (!parsedPortion && portionGrams !== "0")
    ) {
      return null;
    }

    return {
      vendorId: parsedVendorId,
      fulfillment: directFulfillment ?? fulfillment,
      directItem: {
        productId: parsedProductId,
        quantity: parsedQuantity,
        portionGrams: parsedPortion,
      },
    };
  }, [
    vendorId,
    fulfillment,
    productId,
    quantity,
    portionGrams,
    directFulfillment,
  ]);

  const isDelivery = request?.fulfillment === "delivery";
  const displayedAddresses =
    deliveryAddress.selectedAddress &&
    !addresses.some(
      (address) => address.id === deliveryAddress.selectedAddressId,
    )
      ? [deliveryAddress.selectedAddress, ...addresses]
      : addresses;
  const selectedAddress = displayedAddresses.find(
    (address) => address.id === selectedAddressId,
  );
  const canPlaceOrder = Boolean(
    request &&
    quote &&
    userId &&
    !quoteLoading &&
    !quoteError &&
    (!isDelivery || (selectedAddress && !addressLoading && !addressError)),
  );

  useEffect(() => {
    let active = true;

    if (isAuthLoading) return;

    if (!request || !userId) {
      setQuote(null);
      setQuoteLoading(false);
      setQuoteError(
        request
          ? "Sign in to continue to checkout."
          : "Choose a vendor and items to check out.",
      );
      return;
    }

    setQuoteLoading(true);
    setQuoteError("");

    getOrderQuote(request)
      .then((result) => {
        if (active) setQuote(result);
      })
      .catch((error: unknown) => {
        if (active) {
          setQuote(null);
          setQuoteError(
            error instanceof Error
              ? error.message
              : "Checkout could not be loaded.",
          );
        }
      })
      .finally(() => {
        if (active) setQuoteLoading(false);
      });

    return () => {
      active = false;
    };
  }, [request, userId, isAuthLoading, quoteAttempt]);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      if (!isDelivery || !userId || deliveryAddress.isLoading) return;

      setAddressLoading(true);
      setAddressError("");

      const loadAddresses = async () => {
        let preferredAddress: CheckoutAddress | null;

        try {
          preferredAddress = await deliveryAddress.refreshAddress();
        } catch {
          if (active) {
            setAddressError("Saved addresses could not be loaded.");
            setAddressLoading(false);
          }

          return;
        }

        if (!active) return;

        const { data, error } = await supabase
          .from("addresses")
          .select(checkoutAddressColumns)
          .eq("owner_type", "user")
          .eq("owner_id", userId)
          .order("is_default", { ascending: false })
          .order("id", { ascending: false })
          .limit(addressLimit + 1);

        if (!active) return;

        if (error) {
          setAddressError("Saved addresses could not be loaded.");
          setAddressLoading(false);
          return;
        }

        const saved = ((data ?? []) as unknown as CheckoutAddress[]).slice(
          0,
          addressLimit,
        );

        setHasMoreAddresses((data?.length ?? 0) > addressLimit);
        setAddresses(saved);
        setSelectedAddressId((current) =>
          saved.some((address) => address.id === current) ||
          (current !== null && current === preferredAddress?.id)
            ? current
            : (preferredAddress?.id ??
              saved.find((address) => address.is_default)?.id ??
              (saved.length === 1 ? saved[0].id : null)),
        );
        setAddressLoading(false);
      };

      void loadAddresses();

      return () => {
        active = false;
      };
    }, [
      isDelivery,
      userId,
      addressAttempt,
      addressLimit,
      deliveryAddress.isLoading,
      deliveryAddress.selectedAddressId,
      deliveryAddress.refreshAddress,
    ]),
  );

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(app)/cart");
    }
  };

  const handlePlaceOrder = async () => {
    if (!canPlaceOrder || !request || !quote || placing.current) return;

    placing.current = true;
    setIsPlacingOrder(true);
    setOrderError("");

    try {
      checkoutKey.current ??= Crypto.randomUUID();

      const result = await placeOrder(
        request,
        isDelivery ? (selectedAddress?.id ?? null) : null,
        checkoutKey.current,
        quote,
      );

      router.replace({
        pathname: "/(app)/orders/order-confirmation",
        params: { orderId: String(result.orderId) },
      });
    } catch (error) {
      setOrderError(
        error instanceof Error
          ? error.message
          : "Your order could not be placed.",
      );
    } finally {
      placing.current = false;
      setIsPlacingOrder(false);
    }
  };

  return {
    userId,
    loading: isAuthLoading || (quoteLoading && !quote),
    isDelivery,
    directCheckout: Boolean(request?.directItem),
    addresses: displayedAddresses,
    addressLoading: addressLoading || deliveryAddress.isLoading,
    addressError,
    hasMoreAddresses,
    quote,
    quoteError,
    quoteLoading,
    selectedAddress,
    canPlaceOrder,
    isPlacingOrder,
    orderError,
    handleBack,
    handlePlaceOrder,
    changeDirectFulfillment: (mode: Fulfillment) => {
      if (
        !request?.directItem ||
        request.fulfillment === mode ||
        quoteLoading ||
        placing.current
      )
        return;

      setDirectFulfillment(mode);
      setQuoteLoading(true);
      setOrderError("");
    },
    selectAddress: (id: number) => {
      setSelectedAddressId(id);
      setOrderError("");
    },
    retryAddresses: () => setAddressAttempt((attempt) => attempt + 1),
    loadMoreAddresses: () =>
      setAddressLimit((limit) => limit + addressPageSize),
    refreshOrder: () => {
      setOrderError("");
      setQuoteAttempt((attempt) => attempt + 1);
      if (isDelivery) setAddressAttempt((attempt) => attempt + 1);
    },
    openAddressForm: () => {
      if (!placing.current) router.push("/(app)/addresses");
    },
  };
};
