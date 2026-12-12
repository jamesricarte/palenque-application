import { useRef, useState } from "react";

import { supabase } from "@/src/config/supabaseClient";

export const useDeleteAddress = (
  addressId: number,
  userId: string,
  onDeleted: (addressId: number) => void,
) => {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  const deleteLock = useRef(false);

  const confirm = async () => {
    if (deleteLock.current) return;

    deleteLock.current = true;
    setDeleting(true);
    setError("");

    try {
      const result = await supabase
        .from("addresses")
        .delete()
        .eq("id", addressId)
        .eq("owner_id", userId)
        .eq("owner_type", "user");

      if (result.error) throw result.error;

      onDeleted(addressId);
    } catch {
      setError("This address could not be deleted. Try again.");
      setDeleting(false);
      deleteLock.current = false;
    }
  };

  return { deleting, error, confirm };
};
