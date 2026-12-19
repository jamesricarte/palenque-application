import { useEffect, useRef, useState } from "react";

import type { QuickAddProduct } from "@/src/features/app/consumer-tabs/home/quickAddHomeProduct";
import { addBasketItem } from "@/src/features/app/ordering/api";
import {
  getBaseWeightGrams,
  getPortionPrice,
} from "@/src/features/app/ordering/pricing";
import type { PortionChoice } from "@/src/features/app/products/types";

export const useHomeProductPortionSheet = (
  product: QuickAddProduct | null,
  onAdded: () => void,
) => {
  const lock = useRef(false);
  const [choice, setChoice] = useState<PortionChoice>(500);
  const [customGrams, setCustomGrams] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [addError, setAddError] = useState("");
  const unit = product?.units?.name ?? "";
  const stockGrams = Math.floor(
    Number(product?.stock ?? 0) * (getBaseWeightGrams(unit) ?? 0) + 1e-7,
  );
  const grams = choice === "custom" ? Number(customGrams) : choice;
  const price = getPortionPrice(Number(product?.price ?? 0), unit, grams);
  const valid =
    Number.isSafeInteger(grams) &&
    grams > 0 &&
    grams <= 2147483647 &&
    grams <= stockGrams &&
    price > 0;
  const error =
    !Number.isSafeInteger(grams) || grams <= 0 || grams > 2147483647
      ? "Enter a valid weight in grams."
      : grams > stockGrams
        ? "This portion is larger than the weight available."
        : price <= 0
          ? "Choose a larger portion."
          : "";

  useEffect(() => {
    setChoice(stockGrams >= 500 ? 500 : stockGrams >= 250 ? 250 : "custom");
    setCustomGrams(
      stockGrams > 0 && stockGrams < 250 ? String(stockGrams) : "",
    );
    setAddError("");
  }, [product]);

  const handleAdd = async () => {
    if (!product || !valid || lock.current) return;

    lock.current = true;
    setIsAdding(true);
    setAddError("");

    try {
      await addBasketItem(product.id, 1, grams);
      onAdded();
    } catch (failure) {
      setAddError(
        failure instanceof Error
          ? failure.message
          : "Could not add this item. Try again.",
      );
    } finally {
      lock.current = false;
      setIsAdding(false);
    }
  };

  return {
    choice,
    customGrams,
    price,
    stockGrams,
    isAdding,
    error,
    addError,
    valid,
    handleAdd,
    selectChoice: (value: PortionChoice) => {
      setChoice(value);
      setAddError("");
    },
    changeGrams: (value: string) => {
      if (/^\d*$/.test(value)) {
        setCustomGrams(value);
        setAddError("");
      }
    },
  };
};
