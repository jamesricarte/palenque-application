import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import { createVendorProductsHandler } from "./handler.ts";

const defaultSecretKey = JSON.parse(
  Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}",
).default;
const cleanupSecret =
  Deno.env.get("VENDOR_PRODUCTS_CLEANUP_SECRET") ??
  (typeof defaultSecretKey === "string" ? defaultSecretKey : null);

if (!cleanupSecret)
  throw new Error("A vendor-products cleanup signing secret is required.");

const previousCleanupSecrets = [
  Deno.env.get("VENDOR_PRODUCTS_CLEANUP_PREVIOUS_SECRET"),
].filter((secret): secret is string => Boolean(secret));

Deno.serve(
  createVendorProductsHandler(
    supabaseAdmin,
    cleanupSecret,
    previousCleanupSecrets,
  ),
);
