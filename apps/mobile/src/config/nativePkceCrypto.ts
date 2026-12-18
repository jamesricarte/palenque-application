import { digest, getRandomValues, randomUUID } from "expo-crypto";
import { Platform } from "react-native";

if (Platform.OS !== "web" && !globalThis.crypto?.subtle) {
  Object.defineProperty(globalThis, "crypto", {
    configurable: true,
    value: { getRandomValues, randomUUID, subtle: { digest } },
  });
}
