import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import { createMobilePushHandler, type Delivery } from "./handler.ts";

Deno.serve(createMobilePushHandler({
  async claim(batchSize) {
    const { data, error } = await supabaseAdmin.rpc(
      "claim_mobile_push_deliveries",
      { batch_size: batchSize },
    );
    if (error) throw error;
    return data as Delivery[];
  },
  async verify(delivery) {
    const { data, error } = await supabaseAdmin.rpc(
      "verify_mobile_push_delivery",
      {
        delivery_id: delivery.delivery_id,
        lease_token: delivery.lease_token,
      },
    );
    if (error) throw error;
    return data === true;
  },
  async finish(delivery, result) {
    const { data, error } = await supabaseAdmin.rpc(
      "finish_mobile_push_delivery",
      {
        delivery_id: delivery.delivery_id,
        lease_token: delivery.lease_token,
        ...result,
      },
    );
    if (error) throw error;
    return data === true;
  },
  fetcher: fetch,
  workerSecret: Deno.env.get("PUSH_WORKER_SECRET"),
  expoAccessToken: Deno.env.get("EXPO_ACCESS_TOKEN"),
}));
