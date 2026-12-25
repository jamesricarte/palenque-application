import { usePhoneOtpRequest } from "@/src/features/auth/usePhoneOtpRequest";

export default function useRegister() {
  return usePhoneOtpRequest("register");
}
