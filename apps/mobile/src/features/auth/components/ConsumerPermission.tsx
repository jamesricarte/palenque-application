import { PermissionError } from "@/src/features/auth/components/PermissionError";
import { useConsumerPermission } from "@/src/features/auth/useConsumerPermission";

export function ConsumerPermission() {
  const access = useConsumerPermission();
  const switchAccount = {
    label: "Log in with a different account",
    onPress: access.switchAccount,
    loading: access.pending === "logout",
  };

  return (
    <PermissionError
      description={
        access.isAdmin
          ? "Administrator accounts can sign in through the Palenque admin portal."
          : "Register this account as a consumer to shop on Palenque."
      }
      error={access.error}
      primary={
        access.isAdmin
          ? switchAccount
          : {
              label: "Register as a consumer",
              onPress: access.register,
              loading: access.pending === "register",
            }
      }
      secondary={access.isAdmin ? undefined : switchAccount}
    />
  );
}
