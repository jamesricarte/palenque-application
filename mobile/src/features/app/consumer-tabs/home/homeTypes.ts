export type Coordinates = { latitude: number; longitude: number };

export type HomeCategory = { label: string; image: { uri: string } | null };

export type HomeProduct = {
  id: string;
  name: string;
  vendor: string;
  vendorInitials: string;
  price: string;
  category?: string;
  image: { uri: string } | null;
  vendorAvatar: { uri: string } | null;
};

export type HomeMarket = {
  id: string;
  name: string;
  address: string;
  vendorCount: number;
  image: { uri: string } | null;
  distanceInKm: number | null;
};

export type HomeVendor = {
  id: string;
  name: string;
  initials: string;
  category: string;
  marketName: string | null;
  image: { uri: string } | null;
};
