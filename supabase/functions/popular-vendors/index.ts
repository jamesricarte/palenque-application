import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import {
  getManilaWeekWindow,
  rankWeeklyVendors,
  type WeeklySale,
} from "./ranking.ts";

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Content-Type": "application/json",
};
const pageSize = 500;
let cachedResult: {
  expiresAt: number;
  weekStart: string;
  vendors: unknown[];
} | null = null;

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers });
  if (request.method !== "GET")
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers,
    });

  const requestedLimit = Number(
    new URL(request.url).searchParams.get("limit") ?? 10,
  );
  const limit = Number.isFinite(requestedLimit)
    ? Math.min(20, Math.max(1, Math.floor(requestedLimit)))
    : 10;
  const week = getManilaWeekWindow();

  if (
    cachedResult &&
    cachedResult.expiresAt > Date.now() &&
    cachedResult.weekStart === week.start
  ) {
    return new Response(
      JSON.stringify({
        vendors: cachedResult.vendors.slice(0, limit),
        weekStart: week.start,
      }),
      { headers },
    );
  }

  try {
    const sales: WeeklySale[] = [];
    let saleOffset = 0;

    while (true) {
      // Temporarily include pending-payment parents until payment submission is implemented.
      const { data, error } = await supabaseAdmin
        .from("order_items")
        .select(
          "id, product_id, quantity, vendor_orders!inner(vendor_id, order_id, status, orders!inner(status, created_at))",
        )
        .eq("vendor_orders.status", "completed")
        .or(
          "status.eq.completed,and(status.eq.pending_payment,payment_status.eq.pending)",
          { foreignTable: "vendor_orders.orders" },
        )
        .gte("vendor_orders.orders.created_at", week.start)
        .lte("vendor_orders.orders.created_at", week.end)
        .order("id")
        .range(saleOffset, saleOffset + pageSize - 1);

      if (error) throw error;

      (data ?? []).forEach((item: any) => {
        sales.push({
          vendorId: item.vendor_orders.vendor_id,
          orderId: item.vendor_orders.order_id,
          productId: item.product_id,
          quantity: Number(item.quantity),
        });
      });

      if (!data || data.length < pageSize) break;
      saleOffset += pageSize;
    }

    const rankedVendors = rankWeeklyVendors(sales);
    const publicVendors = new Map<number, Record<string, unknown>>();
    const candidateIds = rankedVendors.map((vendor) => vendor.vendorId);

    for (
      let batchOffset = 0;
      batchOffset < candidateIds.length;
      batchOffset += 100
    ) {
      const batchIds = candidateIds.slice(batchOffset, batchOffset + 100);
      let productOffset = 0;

      while (true) {
        const { data, error } = await supabaseAdmin
          .from("products")
          .select(
            "id, categories(name), vendor_id, vendors!inner(id, description, market_id, vendor_status, users!inner(first_name, last_name, profile_image_path))",
          )
          .in("vendor_id", batchIds)
          .eq("status", "active")
          .gt("stock", 0)
          .eq("vendors.vendor_status", "approved")
          .order("id")
          .range(productOffset, productOffset + pageSize - 1);

        if (error) throw error;

        (data ?? []).forEach((product: any) => {
          if (publicVendors.has(product.vendor_id)) return;

          publicVendors.set(product.vendor_id, {
            id: product.vendor_id,
            firstName: product.vendors.users.first_name,
            lastName: product.vendors.users.last_name,
            imagePath: product.vendors.users.profile_image_path,
            category: product.categories?.name ?? "Others",
            marketId: product.vendors.market_id,
          });
        });

        if (!data || data.length < pageSize) break;
        productOffset += pageSize;
      }
    }

    const vendors = rankedVendors
      .filter((vendor) => publicVendors.has(vendor.vendorId))
      .slice(0, 20)
      .map((vendor) => ({
        ...publicVendors.get(vendor.vendorId),
        orderCount: vendor.orderCount,
      }));

    cachedResult = {
      expiresAt: Date.now() + 60_000,
      weekStart: week.start,
      vendors,
    };

    return new Response(
      JSON.stringify({
        vendors: vendors.slice(0, limit),
        weekStart: week.start,
      }),
      { headers },
    );
  } catch (error) {
    console.error("Weekly vendor aggregation failed", error);

    return new Response(
      JSON.stringify({
        error: "Popular vendors are unavailable. Please try again.",
      }),
      { status: 500, headers },
    );
  }
});
