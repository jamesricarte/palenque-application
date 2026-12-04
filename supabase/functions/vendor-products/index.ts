import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import { createVendorProductsHandler } from "./handler.ts";

Deno.serve(
  createVendorProductsHandler(
    supabaseAdmin,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") as string,
  ),
);
