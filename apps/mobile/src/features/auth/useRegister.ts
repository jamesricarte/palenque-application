import { usePhoneOtpRequest } from "@/src/features/auth/usePhoneOtpRequest";

export function useRegister() {
  return usePhoneOtpRequest("register");
}
