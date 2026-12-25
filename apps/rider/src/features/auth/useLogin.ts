import { usePhoneOtpRequest } from "@/src/features/auth/usePhoneOtpRequest";

export default function useLogin() {
  return usePhoneOtpRequest("login");
}
