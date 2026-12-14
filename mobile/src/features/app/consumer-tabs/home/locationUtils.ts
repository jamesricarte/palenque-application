import type { Coordinates } from "@/src/features/app/consumer-tabs/home/homeTypes";

export const formatLocationLabel = (
  province?: string | null,
  city?: string | null,
) =>
  Array.from(new Set([province?.trim(), city?.trim()].filter(Boolean))).join(
    ", ",
  );

export const formatMarketName = (name: string) =>
  /public market/i.test(name) ? name : `${name} Public Market`;

export const calculateDistanceInKm = (from: Coordinates, to: Coordinates) => {
  const toRadians = (value: number) => value * (Math.PI / 180);
  const latitudeDelta = toRadians(to.latitude - from.latitude);
  const longitudeDelta = toRadians(to.longitude - from.longitude);
  const haversine =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(toRadians(from.latitude)) *
      Math.cos(toRadians(to.latitude)) *
      Math.sin(longitudeDelta / 2) ** 2;

  return 6371 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
};

export const formatDistance = (distance: number) =>
  distance < 1
    ? `${Math.round(distance * 1000)} m`
    : `${distance.toFixed(1)} km`;

export const isCoordinates = (value: unknown): value is Coordinates => {
  const coordinates = value as Coordinates | null;

  return (
    typeof coordinates?.latitude === "number" &&
    Number.isFinite(coordinates.latitude) &&
    typeof coordinates.longitude === "number" &&
    Number.isFinite(coordinates.longitude) &&
    Math.abs(coordinates.latitude) <= 90 &&
    Math.abs(coordinates.longitude) <= 180
  );
};
