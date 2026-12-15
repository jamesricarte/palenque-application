import { supabase } from "@/src/config/supabaseClient";
import type {
  Coordinates,
  HomeProduct,
} from "@/src/features/app/consumer-tabs/home/homeTypes";
import { getInitials } from "@/src/utils/getInitials";

const productPageSize = 12;

type RankedProduct = {
  id: number;
  name: string;
  price: number | string;
  unit: string | null;
  image_path: string | null;
  vendor_first_name: string | null;
  vendor_last_name: string | null;
  vendor_profile_image_path: string | null;
  cursor: string;
};

export const fetchHomeProducts = async (
  coordinates: Coordinates | null,
  cursor?: string,
) => {
  const { data, error } = await supabase.rpc("get_home_popular_products", {
    consumer_latitude: coordinates?.latitude,
    consumer_longitude: coordinates?.longitude,
    page_cursor: cursor,
    result_limit: productPageSize + 1,
  });

  if (error) throw error;

  const rows: RankedProduct[] = data ?? [];
  const pageRows = rows.slice(0, productPageSize);
  const categoryResult = pageRows.length
    ? await supabase
        .from("products")
        .select("id, categories(name)")
        .in(
          "id",
          pageRows.map((product) => product.id),
        )
        .overrideTypes<
          { id: number; categories: { name: string } | null }[],
          { merge: false }
        >()
    : { data: [], error: null };

  if (categoryResult.error) throw categoryResult.error;

  const productCategories = new Map(
    (categoryResult.data ?? []).map((product) => [
      product.id,
      product.categories?.name,
    ]),
  );
  const products: HomeProduct[] = pageRows.map((product) => {
    const firstName = product.vendor_first_name ?? "";
    const lastName = product.vendor_last_name ?? "";

    return {
      id: String(product.id),
      name: product.name,
      category: productCategories.get(product.id) ?? "Uncategorized",
      vendor: `${firstName} ${lastName}`.trim() || "Market vendor",
      vendorInitials: getInitials(firstName, lastName),
      price: `₱ ${Number(product.price).toFixed(2)}/${product.unit ?? "unit"}`,
      image: product.image_path
        ? {
            uri: supabase.storage
              .from("products")
              .getPublicUrl(product.image_path).data.publicUrl,
          }
        : null,
      vendorAvatar: product.vendor_profile_image_path
        ? {
            uri: supabase.storage
              .from("users")
              .getPublicUrl(product.vendor_profile_image_path).data.publicUrl,
          }
        : null,
    };
  });

  return {
    products,
    nextCursor:
      rows.length > productPageSize ? pageRows.at(-1)?.cursor : undefined,
  };
};
