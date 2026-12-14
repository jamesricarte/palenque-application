import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

const storageKey = (userId: string) => `selected-delivery-address-${userId}`;

export const readSelectedAddressId = async (userId: string) => {
  const key = storageKey(userId);
  const stored =
    Platform.OS === "web"
      ? typeof window === "undefined"
        ? null
        : window.localStorage.getItem(key)
      : await SecureStore.getItemAsync(key);
  const addressId = Number(stored);

  return stored && Number.isSafeInteger(addressId) && addressId > 0
    ? addressId
    : null;
};

export const saveSelectedAddressId = async (
  userId: string,
  addressId: number,
) => {
  const key = storageKey(userId);
  const value = String(addressId);

  if (Platform.OS === "web") {
    if (typeof window !== "undefined") window.localStorage.setItem(key, value);
  } else {
    await SecureStore.setItemAsync(key, value);
  }
};

export const clearSelectedAddressId = async (userId: string) => {
  const key = storageKey(userId);

  if (Platform.OS === "web") {
    if (typeof window !== "undefined") window.localStorage.removeItem(key);
  } else {
    await SecureStore.deleteItemAsync(key);
  }
};
