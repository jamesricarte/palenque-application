import { Platform } from "react-native";

export const googleMapsBrowserKey =
  process.env.EXPO_PUBLIC_GOOGLE_MAPS_WEB_API_KEY ?? "";

export const googleMapsNativeKey =
  Platform.OS === "ios"
    ? (process.env.EXPO_PUBLIC_GOOGLE_MAPS_IOS_API_KEY ?? "")
    : (process.env.EXPO_PUBLIC_GOOGLE_MAPS_ANDROID_API_KEY ?? "");

export const googleMapsConfigured = Boolean(
  Platform.OS === "web" ? googleMapsBrowserKey : googleMapsNativeKey,
);
