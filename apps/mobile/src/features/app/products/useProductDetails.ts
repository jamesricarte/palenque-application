import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { Keyboard } from "react-native";

import { supabase } from "@/src/config/supabaseClient";
import { addBasketItem } from "@/src/features/app/ordering/api";
import {
  getBaseWeightGrams,
  getPortionPrice,
  roundMoney,
} from "@/src/features/app/ordering/pricing";
import type {
  PortionChoice,
  ProductDetailsRow,
} from "@/src/features/app/products/types";
import { useAuth } from "@/src/hooks/useAuth";
import { useBasketCount } from "@/src/hooks/useBasketCount";
import { useSnackbar } from "@/src/hooks/useSnackbar";
import { getInitials } from "@palenque/shared-utils";

const maximumQuantity = 2147483647;

export const useProductDetails = () => {
  const params = useLocalSearchParams<{ productId: string }>();
  const auth = useAuth();
  const basket = useBasketCount();
  const snackbar = useSnackbar();
  const productId = Number(params.productId);
  const mutationLock = useRef(false);
  const initializedProductId = useRef<number | null>(null);
  const requestedProductId = useRef<number | null>(null);

  const [product, setProduct] = useState<ProductDetailsRow | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const [portionChoice, setPortionChoice] = useState<PortionChoice>(500);
  const [customGrams, setCustomGrams] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [isAdding, setIsAdding] = useState(false);
  const [addError, setAddError] = useState("");

  useFocusEffect(
    useCallback(() => {
      let active = true;

      const fetchProduct = async () => {
        setLoadError(false);

        if (!Object.is(requestedProductId.current, productId)) {
          requestedProductId.current = productId;
          setProduct(null);
          setIsLoading(true);
          setAddError("");
          setQuantity(1);
        }

        try {
          if (!Number.isSafeInteger(productId) || productId < 1) {
            setProduct(null);
            return;
          }

          const result = await supabase
            .from("products")
            .select(
              `
              id, name, description, price, stock, allows_portions, image_path, image_paths,
              units(name),
              vendors(id, description, vendor_status, markets(name), users(first_name, last_name, profile_image_path))
            `,
            )
            .eq("id", productId)
            .eq("status", "active")
            .maybeSingle()
            .overrideTypes<ProductDetailsRow, { merge: false }>();

          if (!active) return;
          if (result.error) throw result.error;

          const nextProduct = result.data;

          if (nextProduct && initializedProductId.current !== productId) {
            const unitGrams = getBaseWeightGrams(nextProduct.units?.name ?? "");
            const availableGrams = Math.floor(
              nextProduct.stock * (unitGrams ?? 0) + 1e-7,
            );
            const initialPortion =
              availableGrams >= 500
                ? 500
                : availableGrams >= 250
                  ? 250
                  : "custom";

            setPortionChoice(initialPortion);
            setCustomGrams(
              availableGrams > 0 && availableGrams < 250
                ? String(availableGrams)
                : "",
            );
          }

          initializedProductId.current = productId;
          setProduct(nextProduct);
        } catch {
          if (active) setLoadError(true);
        } finally {
          if (active) setIsLoading(false);
        }
      };

      void fetchProduct();

      return () => {
        active = false;
      };
    }, [productId, retryKey]),
  );

  const unit = product?.units?.name ?? "unit";
  const baseGrams = getBaseWeightGrams(unit);
  const stock = Number(product?.stock ?? 0);
  const allowsPortions = Boolean(product?.allows_portions && baseGrams);
  const stockGrams = baseGrams ? Math.floor(stock * baseGrams + 1e-7) : 0;
  const portionGrams = allowsPortions
    ? portionChoice === "custom"
      ? Number(customGrams)
      : portionChoice
    : 0;
  const validPortion =
    !allowsPortions ||
    (Number.isSafeInteger(portionGrams) &&
      portionGrams > 0 &&
      portionGrams <= maximumQuantity);
  const stockQuantity = allowsPortions
    ? validPortion
      ? Math.floor(stockGrams / portionGrams)
      : 0
    : Math.floor(stock);
  const quantityLimit = Math.min(stockQuantity, maximumQuantity);
  const portionPrice =
    product && validPortion
      ? getPortionPrice(Number(product.price), unit, portionGrams)
      : 0;
  const vendor = product?.vendors ?? null;
  const vendorUser = vendor?.users;
  const sellerApproved = vendor?.vendor_status === "approved";
  const isAvailable =
    sellerApproved && (allowsPortions ? stockGrams > 0 : stock >= 1);
  const canPurchase = Boolean(
    product &&
    isAvailable &&
    validPortion &&
    quantity <= quantityLimit &&
    portionPrice > 0,
  );
  const portionError =
    isAvailable && allowsPortions && validPortion
      ? stockQuantity === 0
        ? "This portion is larger than the weight available."
        : portionPrice <= 0
          ? "Choose a larger portion."
          : ""
      : "";
  const quantityError =
    validPortion && quantityLimit > 0 && quantity > quantityLimit
      ? "Reduce the quantity to fit the stock available."
      : "";

  const selectPortion = (value: PortionChoice) => {
    setPortionChoice(value);
    setQuantity(1);
    setAddError("");
  };

  const changeCustomGrams = (value: string) => {
    if (!/^\d*$/.test(value)) return;

    setCustomGrams(value);
    setQuantity(1);
    setAddError("");
  };

  const changeQuantity = (change: number) => {
    setQuantity((current) =>
      Math.max(1, Math.min(current + change, quantityLimit)),
    );
    setAddError("");
  };

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/(app)/(consumer-tabs)/home");
  };

  const handleAddToBasket = async () => {
    if (!product || !canPurchase || mutationLock.current) return;
    if (!auth.session) {
      router.push("/(auth)/login");
      return;
    }

    mutationLock.current = true;
    setIsAdding(true);
    setAddError("");
    Keyboard.dismiss();

    try {
      await addBasketItem(product.id, quantity, portionGrams);
      void basket.fetchBasketCount();
      snackbar.showSnackbar("Added to your basket");
    } catch (error) {
      setAddError(
        error instanceof Error
          ? error.message
          : "Could not add this item. Try again.",
      );
    } finally {
      mutationLock.current = false;
      setIsAdding(false);
    }
  };

  return {
    product,
    isLoading,
    loadError,
    portionChoice,
    customGrams,
    quantity,
    quantityError,
    quantityLimit,
    portionPrice,
    portionError,
    basePrice: Number(product?.price ?? 0),
    priceUnit: baseGrams === 1000 ? "kg" : unit,
    subtotal: roundMoney(portionPrice * quantity),
    allowsPortions,
    isAvailable,
    isAdding,
    canPurchase,
    addError,
    basketCount: basket.basketCount,
    productImages: (product?.image_paths?.length
      ? product.image_paths
      : product?.image_path
        ? [product.image_path]
        : []
    ).map(
      (path) =>
        supabase.storage.from("products").getPublicUrl(path).data.publicUrl,
    ),
    productImage: product?.image_path
      ? supabase.storage.from("products").getPublicUrl(product.image_path).data
          .publicUrl
      : null,
    vendorName: vendorUser
      ? `${vendorUser.first_name} ${vendorUser.last_name}`.trim()
      : "Market vendor",
    vendorInitials: vendorUser
      ? getInitials(vendorUser.first_name, vendorUser.last_name)
      : "MV",
    vendorImage: vendorUser?.profile_image_path
      ? supabase.storage
          .from("users")
          .getPublicUrl(vendorUser.profile_image_path).data.publicUrl
      : null,
    vendorMarket: vendor?.markets?.name
      ? `${vendor.markets.name} Public Market`
      : null,
    vendorDescription: vendor?.description?.trim() || null,
    canViewVendor: Boolean(vendor && sellerApproved),
    changeCustomGrams,
    selectPortion,
    changeQuantity,
    handleBack,
    handleRetry: () => setRetryKey((current) => current + 1),
    handleOpenBasket: () => router.push("/(app)/basket"),
    handleOpenVendor: () => {
      if (vendor) router.push(`/(app)/vendors/${vendor.id}`);
    },
    handleAddToBasket,
  };
};
