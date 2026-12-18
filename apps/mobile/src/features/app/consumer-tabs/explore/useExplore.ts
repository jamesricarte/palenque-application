import { useMemo, useState } from "react";

import {
  exploreCategories,
  exploreMarkets,
  exploreProducts,
} from "@/src/features/app/consumer-tabs/explore/explorePreview";

export const useExplore = () => {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  const normalizedSearch = search.trim().toLocaleLowerCase();
  const hasFilters = normalizedSearch.length > 0 || selectedCategory !== "All";

  const products = useMemo(
    () =>
      exploreProducts.filter(
        (product) =>
          (selectedCategory === "All" ||
            product.category === selectedCategory) &&
          [
            product.name,
            product.category,
            product.market,
            product.description,
            product.price,
            exploreMarkets.find((market) => market.name === product.market)
              ?.location,
            exploreMarkets.find((market) => market.name === product.market)
              ?.specialties,
          ]
            .join(" ")
            .toLocaleLowerCase()
            .includes(normalizedSearch),
      ),
    [normalizedSearch, selectedCategory],
  );

  const markets = useMemo(
    () =>
      exploreMarkets.filter(
        (market) =>
          !hasFilters ||
          products.some((product) => product.market === market.name),
      ),
    [hasFilters, products],
  );

  const resetFilters = () => {
    setSearch("");
    setSelectedCategory("All");
  };

  return {
    categories: exploreCategories,
    markets,
    products,
    search,
    setSearch,
    selectedCategory,
    setSelectedCategory,
    hasFilters,
    resetFilters,
  };
};
