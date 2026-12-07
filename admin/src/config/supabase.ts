import { createClient } from "@supabase/supabase-js";

const configuredUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const configuredKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
const supabaseUrl = configuredUrl?.replace(/\/+$/, "");

export const supabaseConfig =
  supabaseUrl && configuredKey
    ? { url: supabaseUrl, publishableKey: configuredKey }
    : null;

export const supabase = supabaseConfig
  ? createClient(supabaseConfig.url, supabaseConfig.publishableKey, {
      auth: { storageKey: "palenque-admin-session" },
    })
  : null;
