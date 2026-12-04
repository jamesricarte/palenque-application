import { themeColors } from "@/src/constants/theme";
import React from "react";
import {
  View,
  Text,
  Pressable,
  Image,
  ActivityIndicator,
  Modal,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";

import { useProductDetails } from "@/src/features/app/products/useProductDetails";
import { useCartCount } from "@/src/hooks/useCartCount";
import { router } from "expo-router";
import ProductDetailsLoadingSkeleton from "@/src/features/app/products/components/ProductDetailsLoadingSkeleton";

const ProductDetailsScreen = () => {
  const { cartCount, fetchCartCount } = useCartCount();

  const {
    product,
    loading,
    quantity,
    subtotal,
    isQuantityModalVisible,
    modalAction,
    handleBack,
    openQuantityModal,
    closeQuantityModal,
    increaseQuantity,
    decreaseQuantity,
    handleConfirmQuantityAction,
    isConfirming,
  } = useProductDetails(fetchCartCount);

  return (
    <SafeAreaView className="flex-1 bg-surface">
      <StatusBar style="dark" />

      {/* Header */}
      <View className="flex-row items-center justify-between px-4 pt-2 pb-5 border-b border-white-600 bg-white">
        <View className="flex-row items-center">
          <Pressable onPress={handleBack} className="mr-3" hitSlop={10}>
            <Ionicons name="arrow-back" size={24} color={themeColors.text} />
          </Pressable>

          <Text className="text-xl font-bold text-brandBlack-500">
            Product Details
          </Text>
        </View>

        <Pressable
          onPress={() => router.push("/(app)/cart")}
          className="relative items-center justify-center w-10 h-10"
          hitSlop={10}
        >
          <Ionicons name="bag-outline" size={26} color={themeColors.text} />

          {cartCount > 0 && (
            <View className="absolute items-center justify-center min-w-[20px] h-5 px-1 rounded-full -top-1 -right-1 bg-primary-500">
              <Text className="text-[11px] font-semibold text-white">
                {cartCount > 99 ? "99+" : cartCount}
              </Text>
            </View>
          )}
        </Pressable>
      </View>

      <View className="flex-1">
        {loading ? (
          <ProductDetailsLoadingSkeleton />
        ) : product ? (
          <>
            <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
              <Image
                source={{ uri: product.image }}
                className="w-full h-[250px]"
                resizeMode="cover"
              />

              <View className="px-4 py-4 bg-white">
                <View className="flex-row items-start justify-between mb-3">
                  <Text className="flex-1 mr-4 text-xl font-bold text-brandBlack-500">
                    {product.name}
                  </Text>

                  <Text className="text-[18px] font-medium text-primary-500">
                    {product.price}
                  </Text>
                </View>

                <View className="self-start px-3 py-1 bg-secondary-500 rounded-full mb-7">
                  <Text className="font-sans text-[12px] text-white">
                    {product.category}
                  </Text>
                </View>

                <View>
                  <Text className="mb-3 text-xl font-medium text-brandBlack-500">
                    Vendor Information
                  </Text>

                  <View className="flex-row gap-2">
                    {product.vendorImage ? (
                      <Image
                        source={{ uri: product.vendorImage }}
                        className="w-8 h-8 rounded-full"
                        resizeMode="cover"
                      />
                    ) : (
                      <View className="items-center justify-center w-8 h-8 rounded-full bg-surface">
                        <Text className="text-[12px] font-semibold text-brandBlack-500">
                          {product.vendorInitials}
                        </Text>
                      </View>
                    )}

                    <Text className="font-sans text-lg text-white-700">
                      {product.vendorName}
                    </Text>
                  </View>
                </View>
              </View>
            </ScrollView>

            {/* Bottom Buttons */}
            <View className="flex-row gap-3 px-4 py-5 bg-white border-t border-white-600">
              <Pressable
                onPress={() => openQuantityModal("cart")}
                className="items-center justify-center flex-1 py-4 border border-primary-500 bg-white rounded-lg"
              >
                <Text className="text-lg font-medium text-primary-500">
                  Add to Cart
                </Text>
              </Pressable>

              <Pressable
                onPress={() => openQuantityModal("buy")}
                className="items-center justify-center flex-1 py-4 bg-primary-500 rounded-lg"
              >
                <Text className="text-lg font-medium text-white">Buy Now</Text>
              </Pressable>
            </View>
          </>
        ) : (
          <View className="items-center justify-center flex-1 px-10">
            <Text className="font-sans text-lg text-center text-white-700">
              Product not found.
            </Text>
          </View>
        )}
      </View>

      <Modal
        visible={isQuantityModalVisible}
        transparent
        animationType="slide"
        onRequestClose={closeQuantityModal}
      >
        <View className="justify-end flex-1 bg-black/40">
          <Pressable
            className="absolute inset-0"
            onPress={closeQuantityModal}
            accessibilityLabel="Close quantity selector"
          />
          <View className="px-4 pt-6 pb-5 bg-white rounded-t-2xl">
            <View className="flex-row items-center justify-between mb-5">
              <Text className="text-xl font-bold text-brandBlack-500">
                Select Quantity
              </Text>

              <Pressable onPress={closeQuantityModal} hitSlop={10}>
                <Ionicons name="close" size={28} color={themeColors.text} />
              </Pressable>
            </View>

            <View className="flex-row items-center justify-between px-4 py-3 mb-5 rounded-lg bg-surface">
              <Pressable
                onPress={decreaseQuantity}
                className="items-center justify-center w-10 h-10 bg-white rounded-full"
              >
                <Ionicons name="remove" size={24} color={themeColors.text} />
              </Pressable>

              <Text className="text-xl font-bold text-brandBlack-500">
                {quantity}
              </Text>

              <Pressable
                onPress={increaseQuantity}
                className="items-center justify-center w-10 h-10 bg-white rounded-full"
              >
                <Ionicons name="add" size={24} color={themeColors.text} />
              </Pressable>
            </View>

            <View className="flex-row items-center justify-between mb-5">
              <Text className="text-[18px] font-semibold text-brandBlack-500">
                Subtotal:
              </Text>

              <Text className="text-[18px] font-medium text-primary-500">
                {subtotal}
              </Text>
            </View>

            <Pressable
              onPress={handleConfirmQuantityAction}
              className="items-center justify-center py-4 rounded-lg bg-primary-500"
            >
              {isConfirming ? (
                <ActivityIndicator size="small" color="white" />
              ) : (
                <Text className="text-lg font-semibold text-white">
                  {modalAction === "buy" ? "Buy Now" : "Add to Cart"}
                </Text>
              )}
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

export default ProductDetailsScreen;
