import "react-native-url-polyfill";
import { createClient } from "@supabase/supabase-js";
import * as SecureStorage from "expo-secure-store";
import { Platform } from "react-native";
import type { Database } from "@palenque/database-types";
import { supabaseConfig } from "@/src/config/supabaseConfig";
import "@/src/config/nativePkceCrypto";

export const ExpoSecureStorageAdapter = {
  getItem: (key: string) => SecureStorage.getItemAsync(key),
  setItem: (key: string, value: string) =>
    SecureStorage.setItemAsync(key, value),
  removeItem: (key: string) => SecureStorage.deleteItemAsync(key),
};

export const supabase = createClient<Database>(
  supabaseConfig.url,
  supabaseConfig.publishableKey,
  {
    auth: {
      flowType: "pkce",
      storage: Platform.OS === "web" ? undefined : ExpoSecureStorageAdapter,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  },
);

export const publicSupabase = createClient<Database>(
  supabaseConfig.url,
  supabaseConfig.publishableKey,
  { accessToken: async () => null },
);
