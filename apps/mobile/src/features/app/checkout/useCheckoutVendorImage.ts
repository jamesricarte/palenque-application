import { useEffect, useState } from "react";

import { supabase } from "@/src/config/supabaseClient";

export const useCheckoutVendorImage = (vendorId: number) => {
  const [image, setImage] = useState<{ vendorId: number; url: string } | null>(null);

  useEffect(() => {
    let active = true;

    const loadImage = async () => {
      const { data, error } = await supabase
        .from("vendors")
        .select("users(profile_image_path)")
        .eq("id", vendorId)
        .maybeSingle();

      if (!active || error) return;

      const profile = data?.users as { profile_image_path: string | null } | null;
      if (!profile?.profile_image_path) return;

      const url = supabase.storage
        .from("users")
        .getPublicUrl(profile.profile_image_path).data.publicUrl;

      setImage({ vendorId, url });
    };

    void loadImage().catch(() => undefined);

    return () => {
      active = false;
    };
  }, [vendorId]);

  return image?.vendorId === vendorId ? image.url : null;
};
