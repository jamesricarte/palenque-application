import "react-native-url-polyfill";
import { createClient } from "@supabase/supabase-js";
import * as SecureStorage from "expo-secure-store";
import { Platform } from "react-native";
import { supabaseConfig } from "@/src/config/supabaseConfig";

export const ExpoSecureStorageAdapter = {
  getItem: (key: string) => SecureStorage.getItemAsync(key),
  setItem: (key: string, value: string) =>
    SecureStorage.setItemAsync(key, value),
  removeItem: (key: string) => SecureStorage.deleteItemAsync(key),
};

export const supabase = createClient(
  supabaseConfig.url,
  supabaseConfig.publishableKey,
  {
    auth: {
      storage: Platform.OS === "web" ? undefined : ExpoSecureStorageAdapter,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  },
);
