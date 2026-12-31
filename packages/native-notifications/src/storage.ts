import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

export const notificationStorage = {
  async get(key: string) {
    return Platform.OS === "web"
      ? (globalThis.localStorage?.getItem(key) ?? null)
      : SecureStore.getItemAsync(key);
  },
  async set(key: string, value: string) {
    if (Platform.OS === "web") {
      globalThis.localStorage?.setItem(key, value);
    } else {
      await SecureStore.setItemAsync(key, value);
    }
  },
};
