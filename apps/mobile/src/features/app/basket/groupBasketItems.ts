import { supabase } from "@/src/config/supabaseClient";
import type {
  BasketGroup,
  BasketItemRow,
} from "@/src/features/app/basket/types";
import {
  getBaseWeightGrams,
  getPortionPrice,
  roundMoney,
} from "@/src/features/app/ordering/pricing";
import { getInitials } from "@palenque/shared-utils";

export const groupBasketItems = (rows: BasketItemRow[]): BasketGroup[] => {
  const groups = new Map<number | null, BasketGroup>();
  const latestItems = new Map<number | null, { addedAt: number; id: number }>();
  const productUsage = new Map<number, number>();
  const lines = rows.map((row) => {
    const product = row.products;
    const unit = product?.units?.name ?? "unit";
    const baseGrams = getBaseWeightGrams(unit);
    const stockStep = row.portion_grams || baseGrams || 1;
    const stock = Math.floor(
      Number(product?.stock ?? 0) * (baseGrams ?? 1) + 1e-7,
    );
    const portionAvailable =
      row.portion_grams === 0 || Boolean(baseGrams && product?.allows_portions);
    const quantity = Number(row.quantity);
    const basePrice = Number(product?.price ?? 0);
    const unitPrice =
      product && portionAvailable
        ? getPortionPrice(basePrice, unit, row.portion_grams)
        : Number(row.unit_price);

    productUsage.set(
      row.product_id,
      (productUsage.get(row.product_id) ?? 0) + stockStep * quantity,
    );

    return {
      row,
      product,
      unit,
      baseGrams,
      stockStep,
      stock,
      portionAvailable,
      quantity,
      basePrice,
      unitPrice,
    };
  });

  for (const line of lines) {
    const vendor = line.product?.vendors;
    const profile = vendor?.users;
    const vendorId = line.product?.vendor_id ?? null;
    const latestItem = latestItems.get(vendorId);
    const addedAt = Date.parse(line.row.added_at);

    if (
      !latestItem ||
      addedAt > latestItem.addedAt ||
      (addedAt === latestItem.addedAt && line.row.id > latestItem.id)
    ) {
      latestItems.set(vendorId, { addedAt, id: line.row.id });
    }

    const vendorAvailable = vendor?.vendor_status === "approved";
    const productAvailable =
      vendorAvailable && line.product?.status === "active";
    const usedStock = productUsage.get(line.row.product_id) ?? 0;
    const unavailableReason = !productAvailable
      ? "This product is unavailable."
      : !line.portionAvailable
        ? "This portion size is no longer available."
        : line.unitPrice <= 0
          ? "This portion size can no longer be purchased."
          : usedStock > line.stock
            ? "Reduce the quantity to fit the stock available."
            : "";
    const group = groups.get(vendorId) ?? {
      vendorId,
      vendorAvailable,
      vendorName: profile
        ? `${profile.first_name} ${profile.last_name}`.trim()
        : vendorId === null
          ? "Unavailable items"
          : "Market vendor",
      vendorMarket: vendor?.markets?.name
        ? `${vendor.markets.name} Public Market`
        : null,
      vendorInitials: profile
        ? getInitials(profile.first_name, profile.last_name)
        : "MV",
      vendorImage: profile?.profile_image_path
        ? supabase.storage
            .from("users")
            .getPublicUrl(profile.profile_image_path).data.publicUrl
        : null,
      subtotal: 0,
      items: [],
    };

    group.items.push({
      id: line.row.id,
      productId: line.row.product_id,
      name: line.product?.name ?? "Unavailable product",
      quantity: line.quantity,
      portionGrams: line.row.portion_grams,
      unit: line.unit,
      priceUnit: line.baseGrams === 1000 ? "kg" : line.unit,
      unitPrice: line.unitPrice,
      basePrice: line.basePrice,
      image: line.product?.image_path
        ? supabase.storage
            .from("products")
            .getPublicUrl(line.product.image_path).data.publicUrl
        : null,
      unavailableReason,
      canIncrease:
        !unavailableReason &&
        usedStock + line.stockStep <= line.stock &&
        line.quantity < 2147483647,
      canView: productAvailable,
    });
    group.subtotal = roundMoney(
      group.subtotal + line.quantity * line.unitPrice,
    );
    groups.set(vendorId, group);
  }

  return Array.from(groups.values()).sort((firstGroup, secondGroup) => {
    const firstItem = latestItems.get(firstGroup.vendorId)!;
    const secondItem = latestItems.get(secondGroup.vendorId)!;

    return (
      secondItem.addedAt - firstItem.addedAt || secondItem.id - firstItem.id
    );
  });
};
