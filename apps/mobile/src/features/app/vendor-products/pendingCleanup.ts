import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

export type PendingProductCleanup = {
  cleanupToken: string;
  requestHash: string;
};
const memoryStore = new Map<string, PendingProductCleanup>();
const getKey = (userId: string, productId: number) =>
  `vendor-product-cleanup-${userId}-${productId}`;

export const readPendingProductCleanup = async (
  userId: string,
  productId: number,
): Promise<PendingProductCleanup | null> => {
  const key = getKey(userId, productId);

  if (memoryStore.has(key)) return memoryStore.get(key) ?? null;

  const value =
    Platform.OS === "web"
      ? typeof window === "undefined"
        ? null
        : window.localStorage.getItem(key)
      : await SecureStore.getItemAsync(key);

  if (!value) return null;

  try {
    const pending = JSON.parse(value);

    return typeof pending?.cleanupToken === "string" &&
      typeof pending?.requestHash === "string"
      ? pending
      : null;
  } catch {
    return null;
  }
};

export const savePendingProductCleanup = async (
  userId: string,
  productId: number,
  pending: PendingProductCleanup,
) => {
  const key = getKey(userId, productId);

  memoryStore.set(key, pending);

  if (Platform.OS === "web") {
    if (typeof window !== "undefined")
      window.localStorage.setItem(key, JSON.stringify(pending));
  } else {
    await SecureStore.setItemAsync(key, JSON.stringify(pending));
  }
};

export const clearPendingProductCleanup = async (
  userId: string,
  productId: number,
) => {
  const key = getKey(userId, productId);

  if (Platform.OS === "web") {
    if (typeof window !== "undefined") window.localStorage.removeItem(key);
  } else {
    await SecureStore.deleteItemAsync(key);
  }

  memoryStore.delete(key);
};
