import React from "react";
import {
  Image,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { LayoutGrid, MapPin, Search, SearchX, X } from "lucide-react-native";

import { themeColors } from "@/src/constants/theme";
import { useExplore } from "@/src/features/app/consumer-tabs/explore/useExplore";

const ExploreScreen = () => {
  const explore = useExplore();

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-white">
      <StatusBar style="dark" />

      <View className="border-b border-border px-4 pb-5 pt-2">
        <Text className="font-bold text-xl text-ink">Explore</Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="pb-6"
      >
        <View className="px-4 pt-3">
          <View className="flex-row items-center gap-3 rounded-full bg-surface pl-4 pr-2">
            <Search size={24} color={themeColors.muted} />
            <TextInput
              value={explore.search}
              onChangeText={explore.setSearch}
              placeholder="Search products and markets"
              placeholderTextColor={themeColors.muted}
              accessibilityLabel="Search sample products and markets"
              className="min-w-0 flex-1 py-3 font-sans text-base text-ink"
              returnKeyType="search"
              autoCorrect={false}
            />
            {explore.search.length > 0 && (
              <Pressable
                onPress={() => explore.setSearch("")}
                accessibilityRole="button"
                accessibilityLabel="Clear search"
                className="h-11 w-11 items-center justify-center"
              >
                <X size={20} color={themeColors.muted} />
              </Pressable>
            )}
          </View>
          <Text className="mt-2 font-sans text-xs text-muted">
            Preview: sample products and prices
          </Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerClassName="gap-5 px-4 pb-4 pt-5"
        >
          {explore.categories.map((category) => (
            <Pressable
              key={category.name}
              onPress={() => explore.setSelectedCategory(category.name)}
              accessibilityRole="button"
              accessibilityLabel={`Show ${category.name.toLowerCase()} products and markets`}
              accessibilityState={{
                selected: explore.selectedCategory === category.name,
              }}
              className="items-center"
            >
              <View
                className={`h-12 w-12 items-center justify-center overflow-hidden rounded-lg border-primary-500 ${explore.selectedCategory === category.name ? "border-2 bg-primary-50" : "border bg-surface"}`}
              >
                {category.image ? (
                  <Image
                    source={category.image}
                    className="h-full w-full"
                    resizeMode="cover"
                  />
                ) : (
                  <LayoutGrid size={24} color={themeColors.primary} />
                )}
              </View>
              <Text
                className={`mt-2 font-medium text-xs ${explore.selectedCategory === category.name ? "text-primary-500" : "text-ink"}`}
              >
                {category.name}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {explore.markets.length > 0 && (
          <>
            <View className="h-2 bg-surface" />
            <View className="py-4">
              <Text className="px-4 font-semibold text-lg text-ink">
                Explore public markets
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerClassName="gap-3 px-4 pt-3"
              >
                {explore.markets.map((market) => (
                  <View
                    key={market.id}
                    className="w-64 overflow-hidden rounded-lg border border-border bg-white"
                  >
                    <Image
                      source={market.image}
                      accessibilityLabel={market.name}
                      className="h-24 w-full"
                      resizeMode="cover"
                    />
                    <View className="p-3">
                      <Text
                        className="font-medium text-sm text-ink"
                        numberOfLines={1}
                      >
                        {market.name}
                      </Text>
                      <View className="mt-1 flex-row items-center gap-1.5">
                        <MapPin size={14} color={themeColors.muted} />
                        <Text className="flex-1 font-sans text-xs text-muted">
                          {market.location}
                        </Text>
                      </View>
                      <Text
                        className="mt-3 font-medium text-xs text-secondary-500"
                        numberOfLines={1}
                      >
                        {market.specialties}
                      </Text>
                    </View>
                  </View>
                ))}
              </ScrollView>
            </View>
          </>
        )}

        <View className="h-2 bg-surface" />
        <View className="px-4 pt-4">
          <View className="flex-row items-center justify-between gap-3">
            <Text className="flex-1 font-semibold text-lg text-ink">
              {explore.selectedCategory === "All"
                ? "Fresh market finds"
                : explore.selectedCategory}
            </Text>
            {explore.hasFilters && (
              <Pressable
                onPress={explore.resetFilters}
                accessibilityRole="button"
                className="min-h-11 justify-center"
              >
                <Text className="font-medium text-sm text-primary-500">
                  Reset
                </Text>
              </Pressable>
            )}
          </View>

          <View className="mt-2 flex-row flex-wrap justify-between">
            {explore.products.map((product) => (
              <View
                key={product.id}
                className="mb-3 w-[48.5%] overflow-hidden rounded-lg border border-border bg-white"
              >
                <View className="aspect-[2/1] w-full overflow-hidden">
                  <Image
                    source={product.image}
                    accessibilityLabel={product.name}
                    className="h-full w-full"
                    resizeMode="cover"
                  />
                </View>
                <View className="px-2.5 pb-4 pt-3">
                  <Text
                    className="font-medium text-sm text-ink"
                    numberOfLines={2}
                  >
                    {product.name}
                  </Text>
                  <Text
                    className="mt-1 font-sans text-xs text-muted"
                    numberOfLines={1}
                  >
                    {product.market}
                  </Text>
                  <Text
                    className="mt-3 font-semibold text-base text-primary-500"
                    adjustsFontSizeToFit
                    numberOfLines={1}
                  >
                    {product.price}
                  </Text>
                </View>
              </View>
            ))}
          </View>

          {explore.products.length === 0 && (
            <View className="items-center px-4 py-12">
              <SearchX size={36} color={themeColors.muted} />
              <Text className="mt-4 font-semibold text-lg text-ink">
                No matching finds
              </Text>
              <Text className="mt-2 text-center font-sans text-sm text-muted">
                Try another product, market, or category.
              </Text>
              <Pressable
                onPress={explore.resetFilters}
                accessibilityRole="button"
                className="mt-5 min-h-11 items-center justify-center rounded-lg bg-primary-500 px-6 py-3"
              >
                <Text className="font-medium text-sm text-white">
                  Show all finds
                </Text>
              </Pressable>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default ExploreScreen;
