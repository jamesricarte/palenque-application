export type MapCoordinate = { latitude: number; longitude: number };

export type AddressMapProps = {
  coordinate: MapCoordinate | null;
  onSelect: (coordinate: MapCoordinate) => void;
  available: boolean;
};

export const initialMapCoordinate: MapCoordinate = {
  latitude: 13.14681,
  longitude: 123.75033,
};
