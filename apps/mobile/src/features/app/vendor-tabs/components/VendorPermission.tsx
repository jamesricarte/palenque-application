import { PermissionError } from "@/src/features/auth/components/PermissionError";

export function VendorPermission({ onReturn }: { onReturn: () => void }) {
  return (
    <PermissionError
      description="An approved vendor account with vendor access is required to manage a store."
      primary={{ label: "Back to shopping", onPress: onReturn }}
    />
  );
}
