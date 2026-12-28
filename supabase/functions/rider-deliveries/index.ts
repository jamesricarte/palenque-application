import { supabaseAdmin as client } from "../_shared/supabaseAdmin.ts";
import { hasAuthenticatedRole } from "../_shared/sessionClaims.ts";

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization,apikey,content-type,x-client-info",
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
};
export const handleDelivery = async (request: Request, vendor = false) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers });
  const respond = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers });
  try {
    if (request.method !== "POST") {
      return respond({ error: "Method unavailable" }, 405);
    }
    const token =
      request.headers.get("Authorization")?.replace(/^Bearer /i, "") ?? "";
    if (!hasAuthenticatedRole(token)) {
      return respond({ error: "Please sign in" }, 401);
    }
    const { data: auth, error: authError } = await client.auth.getUser(token);
    if (authError || !auth.user) {
      return respond({ error: "Please sign in" }, 401);
    }
    const payload = await request.json();
    const actor = auth.user.id;
    if (payload.action === "register" && !vendor) {
      if (!auth.user.phone_confirmed_at || !auth.user.phone) {
        return respond({ error: "Verify your phone first" }, 403);
      }
      if (
        typeof payload.firstName !== "string" ||
        typeof payload.lastName !== "string" ||
        !payload.firstName.trim() ||
        !payload.lastName.trim()
      ) {
        return respond({ error: "First and last name required" }, 400);
      }
      const { error } = await client.rpc("register_rider", {
        p_actor: actor,
        p_first: payload.firstName.trim(),
        p_last: payload.lastName.trim(),
      });
      if (error?.code === "42501") {
        return respond({ error: error.message }, 403);
      }
      if (error) throw error;
      return respond({});
    }

    const access = await client.rpc("has_mobile_role", {
      actor_id: actor,
      required_role: vendor ? "vendor" : "rider",
    });
    if (access.error) throw access.error;
    if (access.data !== true) {
      return respond({
        error: vendor ? "Vendor account required" : "Rider account required",
      }, 403);
    }

    if (vendor && payload.action === "detail") {
      if (
        !Number.isSafeInteger(payload.vendorOrderId) ||
        payload.vendorOrderId < 1
      ) {
        return respond({ error: "Invalid order" }, 400);
      }

      const { data: owned, error: ownershipError } = await client
        .from("vendor_orders")
        .select(
          "id,order_id,vendors!inner(user_id,vendor_status,users!inner(status))",
        )
        .eq("id", payload.vendorOrderId)
        .eq("vendors.user_id", actor)
        .eq("vendors.vendor_status", "approved")
        .eq("vendors.users.status", "active")
        .maybeSingle();
      if (ownershipError) throw ownershipError;
      if (!owned) return respond({ error: "Order unavailable" }, 404);

      const customerContact = payload.includeCustomerPhone === true
        ? client.from("orders")
          .select("users(phone)")
          .eq("id", owned.order_id)
          .eq("fulfillment", "delivery")
          .maybeSingle()
        : Promise.resolve(null);

      const [{ data, error }, contact] = await Promise.all([
        client.from("deliveries")
          .select(
            "id,vendor_order_id,rider_id,status,created_at,accepted_at,picked_up_at,delivered_at",
          )
          .eq("vendor_order_id", payload.vendorOrderId)
          .maybeSingle(),
        customerContact,
      ]);
      if (error) throw error;
      if (contact?.error) throw contact.error;

      const customer = contact?.data?.users;
      const customerProfile = Array.isArray(customer) ? customer[0] : customer;
      const customerFields = contact
        ? { customerPhone: customerProfile?.phone ?? null }
        : {};

      if (!data?.rider_id || payload.includeRider !== true) {
        return respond({ delivery: data, ...customerFields });
      }

      const { data: rider, error: riderError } = await client
        .from("rider_profiles")
        .select(
          "vehicle,plate_number,service_area,users!inner(first_name,last_name,phone,profile_image_path)",
        )
        .eq("user_id", data.rider_id)
        .maybeSingle();
      if (riderError) throw riderError;

      const profile = Array.isArray(rider?.users)
        ? rider.users[0]
        : rider?.users;
      return respond({
        ...customerFields,
        delivery: {
          ...data,
          rider: profile
            ? {
              ...profile,
              vehicle: rider?.vehicle,
              plate_number: rider?.plate_number,
              service_area: rider?.service_area,
            }
            : null,
        },
      });
    }
    if ((payload.action === "list" || payload.action === "detail") && !vendor) {
      const beforeId: unknown = payload.beforeId;
      const cursorPage = payload.action === "list" && beforeId !== undefined;

      if (
        cursorPage && beforeId !== null &&
        !(typeof beforeId === "number" && Number.isSafeInteger(beforeId) &&
          beforeId > 0)
      ) {
        return respond({ error: "Invalid delivery cursor" }, 400);
      }

      const { data: rider, error: riderError } = await client
        .from("rider_profiles")
        .select("*")
        .eq("user_id", actor)
        .maybeSingle();
      if (riderError) throw riderError;
      if (!rider) {
        return respond({ error: "Rider account required" }, 403);
      }
      const customerColumns = payload.action === "detail"
        ? "first_name,last_name,phone,profile_image_path"
        : "first_name,last_name,phone";
      let query = client
        .from("deliveries")
        .select(
          `*,delivery_declines(),vendor_orders!inner(*,orders(*,users(${customerColumns}),addresses(*)),vendors(*,users(first_name,last_name,profile_image_path),markets(*)),order_items(*,products(*)))`,
        )
        .or(
          rider.online
            ? `rider_id.eq.${actor},and(status.eq.offered,rider_id.is.null)`
            : `rider_id.eq.${actor}`,
        )
        .eq("delivery_declines.rider_id", actor)
        .is("delivery_declines", null)
        .order("id", { ascending: false });
      if (payload.action === "list" && payload.status !== undefined) {
        const statuses = ["offered", "assigned", "picked_up", "delivered"];

        if (!statuses.includes(payload.status)) {
          return respond({ error: "Invalid delivery status" }, 400);
        }

        query = query.eq("status", payload.status);
      }

      if (payload.action === "detail") {
        query = query.eq("id", payload.deliveryId);
      }
      const limit = Math.floor(
        Math.min(50, Math.max(1, Number(payload.limit) || 20)),
      );

      if (cursorPage) {
        if (typeof beforeId === "number") {
          query = query.lt("id", beforeId);
        }

        const { data, error } = await query.limit(limit + 1).abortSignal(
          request.signal,
        );
        if (error) throw error;

        const deliveries = data.slice(0, limit);
        const nextBeforeId = data.length > limit
          ? deliveries[limit - 1].id
          : null;

        return respond({ deliveries, nextBeforeId });
      }

      const offset = Math.max(0, Number(payload.offset) || 0);
      const [{ data, error }, { data: profile }] = await Promise.all([
        query.range(offset, offset + limit - 1),
        client.from("users").select("*").eq("user_id", actor).single(),
      ]);
      if (error) throw error;
      const manilaDay = new Date(Date.now() + 8 * 3600000)
        .toISOString()
        .slice(0, 10);
      const dayStart = new Date(manilaDay + "T00:00:00+08:00").toISOString();
      const [{ count: deliveredToday }, { count: activeCount }] = await Promise
        .all([
          client
            .from("deliveries")
            .select("id", { count: "exact", head: true })
            .eq("rider_id", actor)
            .eq("status", "delivered")
            .gte("delivered_at", dayStart),
          client
            .from("deliveries")
            .select("id", { count: "exact", head: true })
            .eq("rider_id", actor)
            .in("status", ["assigned", "picked_up"]),
        ]);
      return respond({
        deliveries: data,
        profile,
        rider,
        stats: {
          deliveredToday: deliveredToday ?? 0,
          activeCount: activeCount ?? 0,
        },
      });
    }
    const actions = vendor
      ? ["status", "paid"]
      : ["availability", "accept", "decline", "pickup", "complete", "paid"];
    if (!actions.includes(payload.action)) {
      return respond({ error: "Invalid action" }, 400);
    }
    const id = vendor ? payload.vendorOrderId : payload.deliveryId;
    if (
      payload.action !== "availability" &&
      (!Number.isSafeInteger(id) || id < 1)
    ) {
      return respond({ error: "Invalid order" }, 400);
    }
    if (
      payload.action === "availability" &&
      typeof payload.online !== "boolean"
    ) {
      return respond({ error: "Invalid availability" }, 400);
    }

    let pickedUpAt: string | null = null;
    if (
      vendor && payload.action === "status" && payload.status === "completed"
    ) {
      if (
        typeof payload.pickedUpAt !== "string" ||
        !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(
          payload.pickedUpAt,
        ) ||
        !Number.isFinite(Date.parse(payload.pickedUpAt)) ||
        new Date(payload.pickedUpAt).toISOString() !== payload.pickedUpAt
      ) {
        return respond({ error: "Select a valid pickup date and time" }, 400);
      }
      pickedUpAt = payload.pickedUpAt;
    }

    const { data, error } = await client.rpc("delivery_workflow", {
      p_actor: actor,
      p_action: vendor ? `vendor_${payload.action}` : payload.action,
      p_id: id ?? null,
      p_online: payload.online ?? null,
      p_paid: payload.paid === true,
      p_status: payload.status ?? null,
      p_picked_up_at: pickedUpAt,
    });
    if (error?.code === "42501") {
      return respond({ error: error.message }, 403);
    }
    if (error) throw error;
    return respond(data);
  } catch (error) {
    return respond(
      {
        error: error instanceof Error
          ? error.message
          : ((error as { message?: string })?.message ?? "Request failed"),
      },
      409,
    );
  }
};
if (import.meta.main) Deno.serve((request) => handleDelivery(request));
