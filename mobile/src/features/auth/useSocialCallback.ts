import { useEffect, useState } from "react";
import { useLocalSearchParams } from "expo-router";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { Platform } from "react-native";
import { completeSocialOAuth } from "@/src/features/auth/socialOAuth";
import {
  getSocialOAuthRouteCode,
  type SocialOAuthCallbackParams,
} from "@/src/features/auth/socialOAuthCallback";
import { getErrorMessage } from "@/src/utils/getErrorMessage";

export function useSocialCallback() {
  const params = useLocalSearchParams<SocialOAuthCallbackParams>();
  const linkingUrl = Linking.useLinkingURL();
  const callbackKey = JSON.stringify([
    params.code,
    params.error,
    params.error_code,
    params.error_description,
    linkingUrl,
  ]);

  const [result, setResult] = useState({
    key: callbackKey,
    complete: false,
    error: "",
  });

  useEffect(() => {
    if (
      Platform.OS === "web" &&
      WebBrowser.maybeCompleteAuthSession().type === "success"
    ) {
      return;
    }

    let active = true;

    setResult({ key: callbackKey, complete: false, error: "" });

    const finish = async () => {
      await completeSocialOAuth(getSocialOAuthRouteCode(params, linkingUrl));
    };

    void finish()
      .then(() => {
        if (active) setResult({ key: callbackKey, complete: true, error: "" });
      })
      .catch((failure: unknown) => {
        if (active)
          setResult({
            key: callbackKey,
            complete: false,
            error: getErrorMessage(
              failure,
              "Couldn't finish signing in. Try again.",
            ),
          });
      });

    return () => {
      active = false;
    };
  }, [callbackKey]);

  return {
    complete: result.key === callbackKey && result.complete,
    error: result.key === callbackKey ? result.error : "",
  };
}
