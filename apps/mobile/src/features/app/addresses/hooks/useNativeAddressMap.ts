import { useEffect, useRef, useState } from "react";
import type MapView from "react-native-maps";

import { googleMapsConfigured } from "@/src/config/googleMaps";
import type { AddressMapProps } from "@/src/features/app/addresses/components/addressMapTypes";

export const useNativeAddressMap = (props: AddressMapProps) => {
  const map = useRef<MapView>(null);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!props.available || !googleMapsConfigured) return;

    setFailed(false);
    setLoaded(false);
    timeout.current = setTimeout(() => setFailed(true), 25000);

    return () => {
      if (timeout.current) clearTimeout(timeout.current);
    };
  }, [props.available]);

  useEffect(() => {
    if (loaded) setFailed(false);
  }, [loaded]);

  useEffect(() => {
    if (props.coordinate && loaded)
      map.current?.animateToRegion(
        { ...props.coordinate, latitudeDelta: 0.008, longitudeDelta: 0.008 },
        250,
      );
  }, [props.coordinate?.latitude, props.coordinate?.longitude, loaded]);

  return {
    map,
    loaded,
    failed,
    onLoaded: () => {
      if (timeout.current) clearTimeout(timeout.current);
      setLoaded(true);
    },
  };
};
