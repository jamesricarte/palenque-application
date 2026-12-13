import { VendorOrderBadge } from "@/src/features/app/vendor-tabs/components/VendorOrderBadge";
import { themeColors } from "@/src/constants/theme";
import React from "react";
import {
  ActivityIndicator,
  View,
  Text,
  RefreshControl,
  ScrollView,
  Pressable,
  Image,
  Switch,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";

import { useProducts } from "@/src/features/app/vendor-tabs/products/useProducts";
import {
  formatProductPrice,
  getProductStatusLabel,
} from "@/src/features/app/vendor-products/formHelpers";
import ProductsLoadingSkeleton from "@/src/features/app/vendor-tabs/products/components/ProductsLoadingSkeleton";

const MyProductsScreen = () => {
  const products = useProducts();

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-surface">
      <StatusBar style="dark" />

      {/* Header */}
      <View className="flex-row items-center justify-between px-4 pt-2 pb-5 border-b border-white-600 bg-white">
        <Text className="text-xl font-bold text-brandBlack-500">
          My Products
        </Text>
        <Pressable
          onPress={products.handleOpenOrders}
          className="relative items-center justify-center w-10 h-10"
          hitSlop={10}
          accessibilityLabel={`Manage orders, ${products.orderCount} orders`}
        >
          <Ionicons name="cube-outline" size={26} color={themeColors.text} />
          <VendorOrderBadge count={products.orderCount} />
        </Pressable>
      </View>

      <View className="flex-1">
        {/* Filters */}
        <View className="px-4 py-4 border-b border-white-600 bg-white">
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerClassName="gap-2"
          >
            {[{ id: "all" as const, name: "All" }, ...products.categories].map(
              (category) => (
              <Pressable
                key={category.id}
                onPress={() => products.handleSelectCategory(category.id)}
                accessibilityRole="button"
                accessibilityState={{
                  selected: products.selectedCategory === category.id,
                }}
                className={`px-4 py-2 rounded-lg border ${products.selectedCategory === category.id ? "bg-primary-500 border-primary-500" : "bg-white border-white-600"}`}
              >
                <Text
                  className={`font-sans text-sm ${products.selectedCategory === category.id ? "text-white" : "text-brandBlack-500"}`}
                >
                  {category.name}
                </Text>
              </Pressable>
              ),
            )}
          </ScrollView>
        </View>
        {products.error ? (
          <View className="flex-row items-center gap-3 border-b border-border bg-white px-4 py-3">
            <Text
              accessibilityRole="alert"
              className="flex-1 font-sans text-sm leading-5 text-danger"
            >
              {products.error}
            </Text>
            <Pressable onPress={products.handleRefresh} className="py-2">
              <Text className="text-sm font-medium text-primary-500">
                Retry
              </Text>
            </Pressable>
          </View>
        ) : null}
        <ScrollView
          className="flex-1"
          contentContainerClassName="px-4 pt-4 pb-28"
          showsVerticalScrollIndicator={false}
          alwaysBounceVertical
          refreshControl={
            <RefreshControl
              enabled={products.canRefresh}
              refreshing={products.refreshing}
              onRefresh={products.handleRefresh}
              tintColor={themeColors.primary}
              colors={[themeColors.primary]}
            />
          }
        >
          {products.loading ? (
            <ProductsLoadingSkeleton />
          ) : products.products.length === 0 ? (
            <View className="items-center px-4 py-16">
              <Ionicons
                name="basket-outline"
                size={40}
                color={themeColors.muted}
              />
              <Text className="mt-4 text-center text-lg font-semibold text-ink">
                {products.selectedCategory === "all"
                  ? "Your store is ready for fresh finds"
                  : "No products in this category"}
              </Text>
              <Text className="mt-2 text-center font-sans text-sm leading-6 text-muted">
                Add a product to start filling your store.
              </Text>
            </View>
          ) : (
            <View className="gap-4">
              {products.products.map((product) => (
                <View
                  key={product.id}
                  className="overflow-hidden rounded-lg border border-border bg-white"
                >
                  <Pressable
                    onPress={() => products.handleOpenProduct(product.id)}
                    accessibilityRole="button"
                    accessibilityLabel={`View ${product.name}`}
                  >
                    {product.imageUrl ? (
                      <Image
                        source={{ uri: product.imageUrl }}
                        className="h-36 w-full"
                        resizeMode="cover"
                      />
                    ) : (
                      <View className="h-36 items-center justify-center bg-surface">
                        <Ionicons
                          name="image-outline"
                          size={34}
                          color={themeColors.muted}
                        />
                      </View>
                    )}
                    <View className="px-4 pt-3 pb-4">
                      <View className="flex-row items-start gap-3">
                        <Text
                          className="flex-1 text-lg font-medium text-ink"
                          numberOfLines={2}
                        >
                          {product.name}
                        </Text>
                        <Ionicons
                          name="chevron-forward"
                          size={20}
                          color={themeColors.muted}
                        />
                      </View>
                      <Text className="mt-1 font-sans text-sm text-muted">
                        {product.category_name} · {product.stock}{" "}
                        {product.unit_name} in stock
                      </Text>
                      <Text className="mt-3 text-lg font-semibold text-primary-500">
                        {formatProductPrice(product)}
                      </Text>
                    </View>
                  </Pressable>
                  <View className="flex-row items-center justify-between gap-4 border-t border-border px-4 py-3">
                    <View className="rounded-full bg-secondary-50 px-3 py-1">
                      <Text className="text-xs font-medium text-secondary-600">
                        {getProductStatusLabel(product)}
                      </Text>
                    </View>
                    <View className="flex-row items-center gap-2">
                      <Text className="font-sans text-xs text-muted">
                        Listed
                      </Text>
                      {products.updatingIds.includes(product.id) ? (
                        <ActivityIndicator
                          size="small"
                          color={themeColors.primary}
                        />
                      ) : (
                        <Switch
                          value={product.status === "active"}
                          onValueChange={() =>
                            products.toggleAvailability(product)
                          }
                          disabled={
                            products.reloading || product.status === "suspended"
                          }
                          accessibilityLabel={`Show ${product.name} in store`}
                          trackColor={{
                            false: themeColors.border,
                            true: themeColors.primary,
                          }}
                          thumbColor={themeColors.white}
                          ios_backgroundColor={themeColors.border}
                        />
                      )}
                    </View>
                  </View>
                </View>
              ))}
            </View>
          )}
          {products.hasMore && (
            <Pressable
              onPress={products.handleLoadMore}
              disabled={products.loadingMore || products.reloading}
              className="mt-4 items-center rounded-lg border border-primary-500 py-3"
            >
              {products.loadingMore ? (
                <ActivityIndicator color={themeColors.primary} />
              ) : (
                <Text className="font-medium text-primary-500">
                  See more products
                </Text>
              )}
            </Pressable>
          )}
        </ScrollView>

        {/* Floating Add Button */}
        <Pressable
          onPress={products.handleAddProduct}
          accessibilityLabel="Add product"
          className="absolute items-center justify-center w-16 h-16 rounded-full shadow-md bottom-6 right-5 bg-primary-500"
          style={{
            elevation: 6,
            shadowColor: themeColors.text,
            shadowOpacity: 0.15,
            shadowRadius: 8,
            shadowOffset: { width: 0, height: 4 },
          }}
        >
          <Ionicons name="add" size={34} color={themeColors.white} />
        </Pressable>
      </View>
    </SafeAreaView>
  );
};

export default MyProductsScreen;
