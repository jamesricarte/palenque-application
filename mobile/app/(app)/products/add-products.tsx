import { themeColors } from "@/src/constants/theme";
import React from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  Image,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";

import { useAddProduct } from "@/src/features/app/products/useAddProduct";

const AddProductScreen = () => {
  const {
    productName,
    category,
    price,
    unit,
    selectedImage,
    categoryOptions,
    unitOptions,
    isSaving,
    loadingOptions,
    optionsError,
    fetchOptions,
    handleBack,
    setProductName,
    setPrice,
    handleSelectImage,
    handleSelectCategory,
    handleSelectUnit,
    handleSaveProduct,
  } = useAddProduct();

  return (
    <SafeAreaView className="flex-1 bg-surface">
      <StatusBar style="dark" />

      {/* Header */}
      <View className="flex-row items-center px-4 pt-2 pb-5 border-b border-white-600 bg-white">
        <Pressable onPress={handleBack} className="mr-3" hitSlop={10}>
          <Ionicons name="arrow-back" size={24} color={themeColors.text} />
        </Pressable>

        <Text className="text-xl font-bold text-brandBlack-500">
          Add Products
        </Text>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: 40,
        }}
        showsVerticalScrollIndicator={false}
      >
        <Text className="font-sans mb-5 text-lg text-brandBlack-500">
          Enter product details below.
        </Text>

        {/* Image Picker */}
        <Pressable
          onPress={handleSelectImage}
          className="items-center justify-center overflow-hidden mb-4 rounded-lg bg-white border border-white-600 h-[150px]"
        >
          {selectedImage ? (
            <Image
              source={{ uri: selectedImage }}
              className="w-full h-full"
              resizeMode="cover"
            />
          ) : (
            <Ionicons name="images" size={28} color={themeColors.muted} />
          )}
        </Pressable>

        {/* Product Name */}
        <TextInput
          value={productName}
          onChangeText={setProductName}
          placeholder="Product Name"
          placeholderTextColor={themeColors.muted}
          className="font-sans p-4 mb-4 text-lg text-brandBlack-500 bg-white border rounded-lg border-white-600"
        />

        {loadingOptions ? (
          <ActivityIndicator className="mb-4" color={themeColors.primary} />
        ) : optionsError ? (
          <Pressable onPress={fetchOptions} className="mb-4">
            <Text className="font-sans text-sm text-danger">{optionsError}</Text>
            <Text className="mt-2 font-medium text-primary-500">Retry</Text>
          </Pressable>
        ) : categoryOptions.length === 0 || unitOptions.length === 0 ? (
          <Text className="mb-4 font-sans text-sm text-muted">
            Categories and units need to be available before adding a product.
          </Text>
        ) : null}

        {/* Category */}
        <Pressable
          onPress={handleSelectCategory}
          className="flex-row items-center justify-between p-4 mb-4 bg-white border rounded-lg border-white-600"
        >
          <Text
            className={`font-sans ${category ? "text-brandBlack-500" : "text-white-700"} text-lg`}
          >
            {category || "Category"}
          </Text>

          <Ionicons name="chevron-down" size={20} color={themeColors.muted} />
        </Pressable>

        {/* Price and Unit */}
        <View className="flex-row gap-3 mb-6">
          <TextInput
            value={price}
            onChangeText={setPrice}
            placeholder="Price"
            placeholderTextColor={themeColors.muted}
            keyboardType="numeric"
            className="font-sans flex-1 p-4 text-lg text-brandBlack-500 bg-white border rounded-lg border-white-600"
          />

          <Pressable
            onPress={handleSelectUnit}
            className="flex-row items-center justify-between flex-1 p-4 bg-white border rounded-lg border-white-600"
          >
            <Text
              className={`font-sans ${unit ? "text-brandBlack-500" : "text-white-700"} text-lg`}
            >
              {unit || "Unit"}
            </Text>

            <Ionicons name="chevron-down" size={20} color={themeColors.muted} />
          </Pressable>
        </View>

        {/* Save Button */}
        <Pressable
          onPress={handleSaveProduct}
          disabled={
            isSaving || loadingOptions || !!optionsError ||
            !categoryOptions.length || !unitOptions.length
          }
          className={`py-4 rounded-lg ${isSaving ? "bg-primary-300" : "bg-primary-500"}`}
        >
          {isSaving ? (
            <ActivityIndicator color={themeColors.white} />
          ) : (
            <Text className="text-lg font-semibold text-center text-white">
              Save Product
            </Text>
          )}
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
};

export default AddProductScreen;
