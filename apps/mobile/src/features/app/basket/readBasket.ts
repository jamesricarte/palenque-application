import { supabase } from "@/src/config/supabaseClient";
import type { BasketItemRow } from "@/src/features/app/basket/types";

const pageSize = 100;

export const readBasket = async (userId: string, isCurrent: () => boolean) => {
  const basket = await supabase
    .from("carts")
    .select("id")
    .eq("user_id", userId)
    .maybeSingle();

  if (basket.error) throw basket.error;
  if (!basket.data || !isCurrent()) return [];

  const rows: BasketItemRow[] = [];
  let lastId = 0;

  while (isCurrent()) {
    const page = await supabase
      .from("cart_items")
      .select(
        `
        id, added_at, product_id, quantity, portion_grams, unit_price,
        products(
          name, vendor_id, price, stock, status, allows_portions, image_path, units(name),
          vendors(vendor_status, markets(name), users(first_name, last_name, profile_image_path))
        )
      `,
      )
      .eq("cart_id", basket.data.id)
      .gt("id", lastId)
      .order("id")
      .limit(pageSize)
      .overrideTypes<BasketItemRow[], { merge: false }>();

    if (page.error) throw page.error;

    rows.push(...page.data);

    if (page.data.length < pageSize) break;

    lastId = page.data[page.data.length - 1].id;
  }

  return rows;
};
