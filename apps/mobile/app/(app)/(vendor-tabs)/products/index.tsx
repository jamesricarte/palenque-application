import {
  FilterPanelList,
  FilterStrip,
  FilterSwipeExclusion,
  FilterTransition,
} from "@palenque/native-ui";
import {
  ChevronRight,
  ImageIcon,
  ClipboardList,
  Plus,
  ShoppingBasket,
} from "lucide-react-native";
import { VendorOrderBadge } from "@/src/features/app/vendor-tabs/components/VendorOrderBadge";
import { themeColors } from "@/src/constants/theme";
import React from "react";
import {
  ActivityIndicator,
  View,
  Text,
  RefreshControl,
  Pressable,
  Image,
  Switch,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";

import { useProducts } from "@/src/features/app/vendor-tabs/products/useProducts";
import {
  formatProductPrice,
  getProductStatusLabel,
} from "@/src/features/app/vendor-screens/vendor-products/formHelpers";
import ProductsLoadingSkeleton from "@/src/features/app/vendor-tabs/products/components/ProductsLoadingSkeleton";

const MyProductsScreen = () => {
  const products = useProducts();
  const categoryFilters = [
    { id: "all" as const, name: "All" },
    ...products.categories,
  ];
  const selectedIndex = categoryFilters.findIndex(
    (category) => category.id === products.selectedCategory,
  );
  const [emptyTitle, emptyDescription] =
    products.selectedCategory === "all"
      ? ["No products yet", "Add a product to start filling your store."]
      : [
          "No products in this category",
          "Choose another category or add a product.",
        ];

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
          <ClipboardList size={26} color={themeColors.text} />
          <VendorOrderBadge count={products.orderCount} />
        </Pressable>
      </View>

      <View className="flex-1">
        {/* Filters */}
        <View className="px-4 py-4 border-b border-white-600 bg-white">
          <FilterStrip
            items={categoryFilters}
            selected={products.selectedCategory}
            getKey={(category) => category.id}
            renderItem={(category) => (
              <Pressable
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
            )}
          />
        </View>
        <FilterTransition
          key={products.filterScope}
          selectedIndex={selectedIndex}
          selectedKey={products.selectedCategory}
          filterKeys={categoryFilters.map((category) => category.id)}
          onSelectFilter={products.handleSelectCategory}
          preview={
            <View className="px-4 pt-4">
              <ProductsLoadingSkeleton />
            </View>
          }
        >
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
          <FilterPanelList
            data={products.products}
            keyExtractor={(product) => String(product.id)}
            className="flex-1"
            contentContainerClassName="gap-4 px-4 pt-4 pb-28"
            showsVerticalScrollIndicator={false}
            alwaysBounceVertical
            onEndReached={
              products.moreError ? undefined : products.handleLoadMore
            }
            onEndReachedThreshold={0.5}
            refreshControl={
              <RefreshControl
                enabled={products.canRefresh}
                refreshing={products.refreshing}
                onRefresh={products.handleRefresh}
                tintColor={themeColors.primary}
                colors={[themeColors.primary]}
              />
            }
            ListEmptyComponent={
              products.loading ? (
                <ProductsLoadingSkeleton />
              ) : products.listLoaded ? (
                <View className="items-center justify-center px-4 py-16">
                  <View className="h-20 w-20 items-center justify-center rounded-full bg-primary-50">
                    <ShoppingBasket size={34} color={themeColors.primary} />
                  </View>
                  <Text className="mt-5 text-center text-xl font-semibold text-brandBlack-500">
                    {emptyTitle}
                  </Text>
                  <Text className="mt-3 text-center font-sans text-base leading-6 text-white-700">
                    {emptyDescription}
                  </Text>
                </View>
              ) : undefined
            }
            ListFooterComponent={
              products.loadingMore ? (
                <ActivityIndicator color={themeColors.primary} />
              ) : products.moreError ? (
                <Pressable
                  onPress={products.handleLoadMore}
                  className="items-center py-3"
                >
                  <Text className="font-medium text-primary-500">
                    Retry loading more products
                  </Text>
                </Pressable>
              ) : undefined
            }
            renderItem={({ item: product }) => (
              <View className="overflow-hidden rounded-lg border border-border bg-white">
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
                      <ImageIcon size={34} color={themeColors.muted} />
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
                      <ChevronRight size={20} color={themeColors.muted} />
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
                    <Text className="font-sans text-xs text-muted">Listed</Text>
                    {products.updatingIds.includes(product.id) ? (
                      <ActivityIndicator
                        size="small"
                        color={themeColors.primary}
                      />
                    ) : (
                      <FilterSwipeExclusion>
                        <Switch
                          value={product.status === "active"}
                          onValueChange={() =>
                            products.toggleAvailability(product)
                          }
                          disabled={product.status === "suspended"}
                          accessibilityLabel={`Show ${product.name} in store`}
                          trackColor={{
                            false: themeColors.border,
                            true: themeColors.primary,
                          }}
                          thumbColor={themeColors.white}
                          ios_backgroundColor={themeColors.border}
                        />
                      </FilterSwipeExclusion>
                    )}
                  </View>
                </View>
              </View>
            )}
          />
        </FilterTransition>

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
          <Plus size={34} color={themeColors.white} />
        </Pressable>
      </View>
    </SafeAreaView>
  );
};

export default MyProductsScreen;
