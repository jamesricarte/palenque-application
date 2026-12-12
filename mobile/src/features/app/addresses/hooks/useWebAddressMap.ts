import { useEffect, useRef, useState } from "react";

import { googleMapsBrowserKey } from "@/src/config/googleMaps";
import {
  initialMapCoordinate,
  type AddressMapProps,
} from "@/src/features/app/addresses/components/addressMapTypes";

type LatLng = { lat: number; lng: number };
type GoogleEvent = { latLng: { lat: () => number; lng: () => number } | null };
type MapInstance = {
  panTo: (point: LatLng) => void;
  addListener: (
    name: string,
    callback: (event: GoogleEvent) => void,
  ) => { remove: () => void };
};
type MarkerInstance = {
  setPosition: (point: LatLng) => void;
  setMap: (map: MapInstance | null) => void;
  addListener: (
    name: string,
    callback: (event: GoogleEvent) => void,
  ) => { remove: () => void };
};
type GoogleMaps = {
  Map: new (
    element: HTMLDivElement,
    options: Record<string, unknown>,
  ) => MapInstance;
  Marker: new (options: Record<string, unknown>) => MarkerInstance;
};
type MapWindow = Window & {
  google?: { maps: GoogleMaps };
  palenqueMapsReady?: () => void;
  gm_authFailure?: () => void;
};

let mapsPromise: Promise<GoogleMaps> | undefined;
const authFailures = new Set<() => void>();

const loadMaps = () => {
  const browser = window as MapWindow;
  if (browser.google?.maps?.Map) return Promise.resolve(browser.google.maps);
  if (mapsPromise) return mapsPromise;

  mapsPromise = new Promise<GoogleMaps>((resolve, reject) => {
    const script = document.createElement("script");
    const timer = setTimeout(() => reject(new Error("Map unavailable")), 15000);
    browser.gm_authFailure = () => {
      authFailures.forEach((onFailure) => onFailure());
      clearTimeout(timer);
      reject(new Error("Map unavailable"));
    };
    browser.palenqueMapsReady = () => {
      clearTimeout(timer);
      if (browser.google?.maps) resolve(browser.google.maps);
      else reject(new Error("Map unavailable"));
    };
    script.onerror = () => {
      clearTimeout(timer);
      reject(new Error("Map unavailable"));
    };
    script.src =
      "https://maps.googleapis.com/maps/api/js?" +
      new URLSearchParams({
        key: googleMapsBrowserKey,
        callback: "palenqueMapsReady",
        loading: "async",
        v: "quarterly",
      });
    script.async = true;
    document.head.appendChild(script);
  }).catch((error) => {
    mapsPromise = undefined;
    throw error;
  });

  return mapsPromise;
};

const toPoint = (coordinate: {
  latitude: number;
  longitude: number;
}): LatLng => ({ lat: coordinate.latitude, lng: coordinate.longitude });

export const useWebAddressMap = (props: AddressMapProps) => {
  const element = useRef<HTMLDivElement>(null);
  const map = useRef<MapInstance | null>(null);
  const marker = useRef<MarkerInstance | null>(null);
  const onSelect = useRef(props.onSelect);
  const coordinate = useRef(props.coordinate);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);

  onSelect.current = props.onSelect;
  coordinate.current = props.coordinate;

  useEffect(() => {
    if (!props.available || !googleMapsBrowserKey) return;
    let active = true;
    const listeners: { remove: () => void }[] = [];
    const fail = () => {
      if (active) {
        setFailed(true);
        setLoading(false);
      }
    };
    authFailures.add(fail);
    setFailed(false);
    setLoading(true);

    loadMaps()
      .then((maps) => {
        if (!active || !element.current) return;
        const instance = new maps.Map(element.current, {
          center: toPoint(coordinate.current ?? initialMapCoordinate),
          zoom: coordinate.current ? 16 : 13,
          streetViewControl: false,
          mapTypeControl: false,
        });
        const pin = new maps.Marker({
          map: instance,
          draggable: true,
          ...(coordinate.current
            ? { position: toPoint(coordinate.current) }
            : {}),
        });
        map.current = instance;
        marker.current = pin;
        const select = (event: GoogleEvent) => {
          if (!event.latLng) return;
          onSelect.current({
            latitude: event.latLng.lat(),
            longitude: event.latLng.lng(),
          });
        };
        listeners.push(
          instance.addListener("click", select),
          pin.addListener("dragend", select),
        );
        setLoading(false);
      })
      .catch(fail);

    return () => {
      active = false;
      authFailures.delete(fail);
      listeners.forEach((listener) => listener.remove());
      marker.current?.setMap(null);
      marker.current = null;
      map.current = null;
    };
  }, [props.available]);

  useEffect(() => {
    if (!props.coordinate) return;
    const point = toPoint(props.coordinate);
    map.current?.panTo(point);
    marker.current?.setPosition(point);
  }, [props.coordinate?.latitude, props.coordinate?.longitude, loading]);

  return { element, failed, loading };
};
