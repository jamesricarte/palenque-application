import { createContext } from "react";
import type { Administrator } from "@/types/auth";

export type AuthState =
  | { status: "loading" }
  | { status: "signed-out"; message?: string }
  | { status: "unavailable"; message: string }
  | { status: "denied"; message: string }
  | { status: "authorized"; admin: Administrator; token: string };

export type AuthContextValue = {
  state: AuthState;
  retry: () => void;
  logout: () => Promise<void>;
  handleAccessError: (error: unknown) => boolean;
};

export const AuthContext = createContext<AuthContextValue | null>(null);
