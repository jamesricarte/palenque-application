import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import { createAddressLocationHandler } from "./handler.ts";

Deno.serve(
  createAddressLocationHandler(
    supabaseAdmin,
    Deno.env.get("GOOGLE_MAPS_SERVER_API_KEY"),
    fetch,
    Deno.env.get("LOCATIONIQ_SERVER_API_KEY"),
  ),
);
