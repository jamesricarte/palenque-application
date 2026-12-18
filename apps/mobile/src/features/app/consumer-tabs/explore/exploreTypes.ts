import type { ImageSourcePropType } from "react-native";

export type ExploreCategory = {
  name: string;
  image?: ImageSourcePropType;
};

export type ExploreProduct = {
  id: string;
  name: string;
  category: string;
  market: string;
  description: string;
  price: string;
  image: ImageSourcePropType;
};

export type ExploreMarket = {
  id: string;
  name: string;
  location: string;
  specialties: string;
  image: ImageSourcePropType;
};
