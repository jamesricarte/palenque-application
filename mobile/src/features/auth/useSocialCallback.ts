import { useEffect, useState } from "react";
import { useLocalSearchParams } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { Platform } from "react-native";
import { completeSocialOAuth } from "@/src/features/auth/socialOAuth";
import { getErrorMessage } from "@/src/utils/getErrorMessage";

export function useSocialCallback() {
  const { code } = useLocalSearchParams<{ code?: string }>();
  const [complete, setComplete] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (
      Platform.OS === "web" &&
      WebBrowser.maybeCompleteAuthSession().type === "success"
    ) {
      return;
    }

    if (typeof code !== "string" || !code) {
      setError("The provider couldn't complete sign-in. Try again.");
      return;
    }

    let active = true;

    void completeSocialOAuth(code)
      .then(() => {
        if (active) setComplete(true);
      })
      .catch((failure: unknown) => {
        if (active)
          setError(
            getErrorMessage(failure, "Couldn't finish signing in. Try again."),
          );
      });

    return () => {
      active = false;
    };
  }, [code]);

  return { complete, error };
}
