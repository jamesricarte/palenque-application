import axios from "axios";
import {
  isAuthSessionMissingError,
  type AuthError,
  type Session,
} from "@supabase/supabase-js";
import { supabase } from "@/src/config/supabaseClient";
import { supabaseConfig } from "@/src/config/supabaseConfig";

const invalidSessionCodes = new Set([
  "bad_jwt",
  "refresh_token_already_used",
  "refresh_token_not_found",
  "session_expired",
  "session_not_found",
  "user_banned",
  "user_not_found",
]);

export const isRejectedAuthSession = (error: AuthError) =>
  isAuthSessionMissingError(error) ||
  error.status === 401 ||
  invalidSessionCodes.has(error.code ?? "");

const authorizationHeaders = (session: Session) => ({
  apikey: supabaseConfig.publishableKey,
  Authorization: `Bearer ${session.access_token}`,
});

const getSession = async () => {
  const { data, error } = await supabase.auth.getSession();

  if (error) throw error;
  return data.session;
};

export const signOutRejectedSession = async (rejected: Session) => {
  const { data, error } = await supabase.auth.getSession();

  if (error && !isRejectedAuthSession(error)) throw error;
  if (!data.session) return true;
  if (data.session.access_token !== rejected.access_token) return false;

  const signOut = await supabase.auth.signOut({ scope: "local" });

  if (signOut.error && !isRejectedAuthSession(signOut.error))
    throw signOut.error;
  return true;
};

export const validateRiderSession = async (session: Session) => {
  try {
    const { data } = await axios.get<{ id: string }>(
      supabaseConfig.url + "/auth/v1/user",
      {
        headers: {
          ...authorizationHeaders(session),
          "X-Supabase-Api-Version": "2024-01-01",
        },
        timeout: 12_000,
      },
    );

    return data.id === session.user.id;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const code =
        error.response?.data?.error_code ?? error.response?.data?.code;

      if (error.response?.status === 401 || invalidSessionCodes.has(code)) {
        return false;
      }
    }

    throw new Error("Unable to verify your session. Please try again.");
  }
};

const sendRiderRequest = async (
  session: Session,
  action: string,
  payload: Record<string, unknown>,
  signal?: AbortSignal,
) => {
  try {
    const response = await axios.post(
      supabaseConfig.url + "/functions/v1/rider-deliveries",
      { action, ...payload },
      { headers: authorizationHeaders(session), signal },
    );

    return response.data;
  } catch (error) {
    throw Object.assign(
      new Error(
        axios.isAxiosError(error)
          ? error.response?.data?.error || error.message
          : "Request failed.",
      ),
      {
        status: axios.isAxiosError(error) ? error.response?.status : undefined,
      },
    );
  }
};

export async function riderApi(
  action: string,
  payload: Record<string, unknown> = {},
  options: { signal?: AbortSignal; accountId?: string } = {},
) {
  const session = await getSession();

  if (!session) throw new Error("Please sign in again.");

  if (options.accountId && session.user.id !== options.accountId) {
    throw new Error("Your session changed. Please try again.");
  }

  try {
    return await sendRiderRequest(session, action, payload, options.signal);
  } catch (error) {
    if (
      options.signal?.aborted ||
      (error as { status?: number }).status !== 401
    ) {
      throw error;
    }
  }

  let renewed = await getSession();

  if (renewed?.user.id !== session.user.id) {
    throw new Error("Your session changed. Please try again.");
  }

  if (renewed.access_token === session.access_token) {
    const { data, error } = await supabase.auth.refreshSession();

    if (error) {
      if (isRejectedAuthSession(error)) {
        await signOutRejectedSession(session);
      }

      throw error;
    }

    renewed = data.session ?? (await getSession());
  }

  if (renewed?.user.id !== session.user.id) {
    throw new Error("Your session changed. Please try again.");
  }

  try {
    return await sendRiderRequest(renewed, action, payload, options.signal);
  } catch (error) {
    if (
      options.signal?.aborted ||
      (error as { status?: number }).status !== 401
    ) {
      throw error;
    }

    if (!(await validateRiderSession(renewed))) {
      await signOutRejectedSession(renewed);
      throw new Error("Please sign in again.");
    }

    throw new Error("Unable to verify your session. Please try again.");
  }
}
