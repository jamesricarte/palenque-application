import { usePhoneOtpRequest } from "@/src/features/auth/usePhoneOtpRequest";

export function useLogin() {
  return usePhoneOtpRequest("login");
}
