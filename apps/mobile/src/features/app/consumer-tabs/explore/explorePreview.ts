import type {
  ExploreCategory,
  ExploreMarket,
  ExploreProduct,
} from "@/src/features/app/consumer-tabs/explore/exploreTypes";

export const exploreCategories: ExploreCategory[] = [
  { name: "All" },
  { name: "Seafood", image: require("@/src/assets/Seafood.png") },
  { name: "Meat", image: require("@/src/assets/MeatCategory.png") },
  { name: "Poultry", image: require("@/src/assets/Poultry.png") },
  { name: "Vegetables", image: require("@/src/assets/Vegetables.png") },
  { name: "Fruits", image: require("@/src/assets/Fruits.png") },
];

export const exploreMarkets: ExploreMarket[] = [
  {
    id: "preview-legazpi",
    name: "Legazpi City Public Market",
    location: "Legazpi City, Albay",
    specialties: "Seafood & everyday essentials",
    image: require("@/src/assets/Legazpi_City_Public_Market_image.jpg"),
  },
  {
    id: "preview-daraga",
    name: "Daraga Public Market",
    location: "Daraga, Albay",
    specialties: "Produce, poultry & local favorites",
    image: require("@/src/assets/Daraga_Public_Market_image.jpg"),
  },
];

export const exploreProducts: ExploreProduct[] = [
  {
    id: "preview-tuna",
    name: "Yellowfin tuna",
    category: "Seafood",
    market: "Legazpi City Public Market",
    description: "A fresh start for sinigang night.",
    price: "₱190.00/kg",
    image: require("@/src/assets/Tuna.jpg"),
  },
  {
    id: "preview-vegetables",
    name: "Garden vegetables",
    category: "Vegetables",
    market: "Daraga Public Market",
    description: "Colorful picks for everyday cooking.",
    price: "₱80.00/kg",
    image: require("@/src/assets/Vegetables.png"),
  },
  {
    id: "preview-meat",
    name: "Fresh pork cuts",
    category: "Meat",
    market: "Legazpi City Public Market",
    description: "Bring your favorite family recipe to life.",
    price: "₱320.00/kg",
    image: require("@/src/assets/Meat.jpg"),
  },
  {
    id: "preview-chicken",
    name: "Whole chicken",
    category: "Poultry",
    market: "Daraga Public Market",
    description: "A versatile pick for the family table.",
    price: "₱200.00/kg",
    image: require("@/src/assets/Chicken.jpg"),
  },
  {
    id: "preview-fruits",
    name: "Seasonal fruits",
    category: "Fruits",
    market: "Daraga Public Market",
    description: "A little sweetness for your fruit bowl.",
    price: "₱120.00/kg",
    image: require("@/src/assets/Fruits.png"),
  },
];
