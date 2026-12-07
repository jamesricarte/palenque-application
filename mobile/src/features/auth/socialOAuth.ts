import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { Platform } from "react-native";
import { supabase } from "@/src/config/supabaseClient";
import {
  hasPendingPhoneRole,
  type SocialProvider,
} from "@/src/features/auth/socialAccount";

const callbackPath = "auth/callback";

let callbackExchange: { code: string; result: Promise<void> } | undefined;

export function completeSocialOAuth(code: string) {
  if (callbackExchange?.code === code) return callbackExchange.result;

  const result = (async () => {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (error || !hasPendingPhoneRole(data.session)) {
      if (data.session) await supabase.auth.signOut({ scope: "local" });
      throw new Error("Couldn't finish signing in. Try again.");
    }
  })();

  callbackExchange = { code, result };
  return result;
}

export async function openSocialOAuth(provider: SocialProvider) {
  const redirectTo =
    Platform.OS === "web"
      ? Linking.createURL(callbackPath)
      : Linking.createURL(callbackPath, { scheme: "palenque" });

  if (Platform.OS !== "web" && redirectTo !== "palenque://auth/callback") {
    throw new Error(
      "Open Palenque in a native build to continue with Google or Facebook.",
    );
  }

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo,
      skipBrowserRedirect: true,
      ...(provider === "facebook" && { scopes: "email public_profile" }),
    },
  });

  if (error || !data.url)
    throw new Error("Couldn't open the sign-in page. Try again.");

  const providerUrl = new URL(data.url);
  if (
    providerUrl.searchParams.get("code_challenge_method")?.toLowerCase() !==
    "s256"
  ) {
    throw new Error("Secure browser sign-in isn't available on this device.");
  }

  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);

  if (result.type !== "success") return false;
  if (result.url.split(/[?#]/, 1)[0] !== redirectTo.split(/[?#]/, 1)[0]) {
    throw new Error("Couldn't finish signing in. Try again.");
  }

  const { queryParams } = Linking.parse(result.url);
  const code = queryParams?.code;

  if (typeof code !== "string" || !code) {
    throw new Error("The provider couldn't complete sign-in. Try again.");
  }

  await completeSocialOAuth(code);
  return true;
}
