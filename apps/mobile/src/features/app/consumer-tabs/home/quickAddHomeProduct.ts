import { supabase } from "@/src/config/supabaseClient";
import { addBasketItem } from "@/src/features/app/ordering/api";
import { getBaseWeightGrams } from "@/src/features/app/ordering/pricing";

export type QuickAddProduct = {
  id: number;
  name: string;
  price: number;
  stock: number;
  allows_portions: boolean;
  units: { name: string } | null;
  vendors: { vendor_status: string } | null;
};

export const quickAddHomeProduct = async (productId: string) => {
  const numericId = Number(productId);

  if (!Number.isSafeInteger(numericId) || numericId < 1) {
    throw new Error("This product is no longer available.");
  }

  const result = await supabase
    .from("products")
    .select(
      "id, name, price, stock, allows_portions, units(name), vendors(vendor_status)",
    )
    .eq("id", numericId)
    .eq("status", "active")
    .maybeSingle()
    .overrideTypes<QuickAddProduct, { merge: false }>();

  if (result.error) throw new Error("Could not load this product. Try again.");

  const product = result.data;
  const baseWeight = getBaseWeightGrams(product?.units?.name ?? "");
  const allowsPortions = Boolean(product?.allows_portions && baseWeight);
  const stock = Number(product?.stock ?? 0);
  const available = allowsPortions
    ? Math.floor(stock * (baseWeight ?? 0) + 1e-7) > 0
    : stock >= 1;

  if (!product || product.vendors?.vendor_status !== "approved" || !available) {
    throw new Error("This product is no longer available.");
  }

  if (allowsPortions) return product;

  await addBasketItem(numericId, 1, 0);

  return null;
};
