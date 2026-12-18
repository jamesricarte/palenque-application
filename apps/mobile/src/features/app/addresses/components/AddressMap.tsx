import { ActivityIndicator, View } from "react-native";
import MapView, { Marker, PROVIDER_GOOGLE } from "react-native-maps";

import { themeColors } from "@/src/constants/theme";
import { useNativeAddressMap } from "@/src/features/app/addresses/hooks/useNativeAddressMap";
import { googleMapsConfigured } from "@/src/config/googleMaps";
import { AddressMapUnavailable } from "@/src/features/app/addresses/components/AddressMapUnavailable";
import {
  initialMapCoordinate,
  type AddressMapProps,
} from "@/src/features/app/addresses/components/addressMapTypes";

export const AddressMap = (props: AddressMapProps) => {
  const map = useNativeAddressMap(props);

  if (!props.available || !googleMapsConfigured || map.failed)
    return <AddressMapUnavailable />;

  return (
    <View className="h-[260px] overflow-hidden rounded-lg border border-border">
      <MapView
        ref={map.map}
        onMapLoaded={map.onLoaded}
        provider={PROVIDER_GOOGLE}
        style={{ flex: 1 }}
        initialRegion={{
          ...(props.coordinate ?? initialMapCoordinate),
          latitudeDelta: 0.025,
          longitudeDelta: 0.025,
        }}
        onPress={(event) => props.onSelect(event.nativeEvent.coordinate)}
        accessibilityLabel="Delivery location map. Tap to choose your address."
      >
        {props.coordinate ? (
          <Marker
            coordinate={props.coordinate}
            draggable
            onDragEnd={(event) => props.onSelect(event.nativeEvent.coordinate)}
            title="Delivery location"
          />
        ) : null}
      </MapView>
      {!map.loaded ? (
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
