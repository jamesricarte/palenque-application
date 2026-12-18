import { ActivityIndicator, View } from "react-native";

import { googleMapsConfigured } from "@/src/config/googleMaps";
import { themeColors } from "@/src/constants/theme";
import { AddressMapUnavailable } from "@/src/features/app/addresses/components/AddressMapUnavailable";
import type { AddressMapProps } from "@/src/features/app/addresses/components/addressMapTypes";
import { useWebAddressMap } from "@/src/features/app/addresses/hooks/useWebAddressMap";

export const AddressMap = (props: AddressMapProps) => {
  const map = useWebAddressMap(props);

  if (!props.available || !googleMapsConfigured || map.failed)
    return <AddressMapUnavailable />;

  return (
    <View className="h-[260px] overflow-hidden rounded-lg border border-border">
      <div
        ref={map.element}
        style={{ width: "100%", height: "100%" }}
        aria-label="Delivery location map. Click to choose your address."
      />
      {map.loading ? (
        <View
          className="absolute inset-0 items-center justify-center bg-surface"
          pointerEvents="none"
        >
          <ActivityIndicator color={themeColors.primary} />
        </View>
      ) : null}
    </View>
  );
};
