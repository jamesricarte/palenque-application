import { createClient } from "npm:@supabase/supabase-js@2.120.1";

const getDefaultSecretKey = () => {
  const secretKeysValue = Deno.env.get("SUPABASE_SECRET_KEYS");

  if (!secretKeysValue)
    throw new Error(
      "Supabase secret keys are missing from the Edge Function runtime.",
    );

  const secretKeys = JSON.parse(secretKeysValue) as Record<string, unknown>;
  const defaultSecretKey = secretKeys.default;

  if (typeof defaultSecretKey === "string" && defaultSecretKey.length > 0)
    return defaultSecretKey;

  throw new Error(
    "The default Supabase secret key is missing from the Edge Function runtime.",
  );
};

const secretKey = getDefaultSecretKey();
const fetchWithSecretApiKeyOnly: typeof fetch = (input, init) => {
  const headers = new Headers(input instanceof Request ? input.headers : undefined);

  const initHeaders = init && "headers" in init ? init.headers : undefined;
  new Headers(initHeaders).forEach((value, name) => headers.set(name, value));

  if (headers.get("Authorization") === `Bearer ${secretKey}`)
    headers.delete("Authorization");

  return fetch(input, { ...init, headers });
};

export const supabaseAdmin = createClient(
  Deno.env.get("SUPABASE_URL") as string,
  secretKey,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
    global: {
      fetch: fetchWithSecretApiKeyOnly,
    },
  },
);
