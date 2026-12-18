import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import {
  getSocialOAuthCallbackCode,
  getSocialOAuthFailureMessage,
} from "@/src/features/auth/socialOAuthCallback";
import { Platform } from "react-native";
import { supabase } from "@/src/config/supabaseClient";
import {
  hasExpectedSocialRole,
  needsSocialPhoneVerification,
  type SocialProvider,
} from "@/src/features/auth/socialAccount";

const callbackPath = "auth/callback";

let callbackExchange: { code: string; result: Promise<void> } | undefined;
let returningSessionToken: string | undefined;
let activeOAuthAttempt: Promise<boolean> | undefined;

export function consumeReturningSocialSignIn(accessToken?: string) {
  if (!accessToken || accessToken !== returningSessionToken) return false;

  returningSessionToken = undefined;
  return true;
}

export function completeSocialOAuth(code: string) {
  if (callbackExchange?.code === code) return callbackExchange.result;

  const result = (async () => {
    returningSessionToken = undefined;

    const {
      data: { session },
      error,
    } = await supabase.auth.exchangeCodeForSession(code);

    if (error || !session || !hasExpectedSocialRole(session)) {
      if (session) await supabase.auth.signOut({ scope: "local" });
      throw new Error(
        error?.code
          ? getSocialOAuthFailureMessage(error.code)
          : "Couldn't finish signing in. Try again.",
      );
    }

    if (!needsSocialPhoneVerification(session)) {
      returningSessionToken = session.access_token;
    }
  })();

  callbackExchange = { code, result };
  return result;
}

export function openSocialOAuth(provider: SocialProvider) {
  if (activeOAuthAttempt) return activeOAuthAttempt;

  const attempt = startSocialOAuth(provider);

  activeOAuthAttempt = attempt;
  void attempt
    .finally(() => {
      if (activeOAuthAttempt === attempt) activeOAuthAttempt = undefined;
    })
    .catch(() => {});

  return attempt;
}

async function startSocialOAuth(provider: SocialProvider) {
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

  await completeSocialOAuth(getSocialOAuthCallbackCode(result.url));
  return true;
}
