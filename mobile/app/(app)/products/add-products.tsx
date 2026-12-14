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

import { OptionBottomSheet } from "@/src/components/ui/OptionBottomSheet";
import { ImageSourceBottomSheet } from "@/src/components/ui/ImageSourceBottomSheet";
import { useAddProduct } from "@/src/features/app/products/useAddProduct";
import { ProductPortionToggle } from "@/src/features/app/vendor-products/components/ProductPortionToggle";

const AddProductScreen = () => {
  const addProduct = useAddProduct();

  return (
    <SafeAreaView className="flex-1 bg-surface">
      <StatusBar style="dark" />

      {/* Header */}
      <View className="flex-row items-center px-4 pt-2 pb-5 border-b border-white-600 bg-white">
        <Pressable
          onPress={addProduct.handleBack}
          className="mr-3"
          hitSlop={10}
        >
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
        keyboardShouldPersistTaps="handled"
      >
        <Text className="font-sans mb-5 text-lg text-brandBlack-500">
          Enter product details below.
        </Text>

        {/* Image Picker */}
        <Pressable
          onPress={addProduct.handleSelectImage}
          disabled={addProduct.isSaving}
          className="items-center justify-center overflow-hidden mb-4 rounded-lg bg-white border border-white-600 h-[150px]"
        >
          {addProduct.selectedImage ? (
            <Image
              source={{ uri: addProduct.selectedImage }}
              className="w-full h-full"
              resizeMode="cover"
            />
          ) : (
            <Ionicons name="images" size={28} color={themeColors.muted} />
          )}
        </Pressable>

        {/* Product Name */}
        <TextInput
          editable={!addProduct.isSaving}
          accessibilityLabel="Product name"
          maxLength={120}
          value={addProduct.productName}
          onChangeText={addProduct.setProductName}
          placeholder="Product Name"
          placeholderTextColor={themeColors.muted}
          className="font-sans p-4 mb-4 text-lg text-brandBlack-500 bg-white border rounded-lg border-white-600"
        />

        <TextInput
          editable={!addProduct.isSaving}
          accessibilityLabel="Product description (optional)"
          maxLength={1000}
          multiline
          textAlignVertical="top"
          value={addProduct.description}
          onChangeText={addProduct.setDescription}
          placeholder="Product description (optional)"
          placeholderTextColor={themeColors.muted}
          className="mb-4 min-h-24 rounded-lg border border-white-600 bg-white p-4 font-sans text-lg text-brandBlack-500"
        />

        {addProduct.loadingOptions ? (
          <ActivityIndicator className="mb-4" color={themeColors.primary} />
        ) : addProduct.optionsError ? (
          <Pressable onPress={addProduct.fetchOptions} className="mb-4">
            <Text className="font-sans text-sm text-danger">
              {addProduct.optionsError}
            </Text>
            <Text className="mt-2 font-medium text-primary-500">Retry</Text>
          </Pressable>
        ) : addProduct.categoryOptions.length === 0 ||
          addProduct.unitOptions.length === 0 ? (
          <Text className="mb-4 font-sans text-sm text-muted">
            Categories and units need to be available before adding a product.
          </Text>
        ) : null}

        {/* Category */}
        <Pressable
          onPress={addProduct.openCategory}
          disabled={
            addProduct.isSaving ||
            addProduct.loadingOptions ||
            !!addProduct.optionsError
          }
          accessibilityRole="button"
          accessibilityLabel="Select category"
          className="flex-row items-center justify-between p-4 mb-4 bg-white border rounded-lg border-white-600"
        >
          <Text
            className={`font-sans ${addProduct.category ? "text-brandBlack-500" : "text-white-700"} text-lg`}
          >
            {addProduct.category || "Category"}
          </Text>

          <Ionicons name="chevron-down" size={20} color={themeColors.muted} />
        </Pressable>

        {/* Price and Unit */}
        <View className="flex-row gap-3 mb-6">
          <View className="flex-row items-center flex-1 px-4 bg-white border rounded-lg border-white-600">
            <Text className="mr-2 font-sans text-lg text-brandBlack-500">
              ₱
            </Text>
            <TextInput
              value={addProduct.price}
              onChangeText={addProduct.setPrice}
              editable={!addProduct.isSaving}
              accessibilityLabel="Price in Philippine pesos"
              placeholder="Price"
              placeholderTextColor={themeColors.muted}
              keyboardType="decimal-pad"
              className="flex-1 py-4 font-sans text-lg text-brandBlack-500"
            />
          </View>

          <Pressable
            onPress={addProduct.openUnit}
            disabled={
              addProduct.isSaving ||
              addProduct.loadingOptions ||
              !!addProduct.optionsError
            }
            accessibilityRole="button"
            accessibilityLabel="Select unit"
            className="flex-row items-center justify-between flex-1 p-4 bg-white border rounded-lg border-white-600"
          >
            <Text
              className={`font-sans ${addProduct.unit ? "text-brandBlack-500" : "text-white-700"} text-lg`}
            >
              {addProduct.unit || "Unit"}
            </Text>

            <Ionicons name="chevron-down" size={20} color={themeColors.muted} />
          </Pressable>
        </View>

        <TextInput
          value={addProduct.stock}
          onChangeText={addProduct.setStock}
          editable={!addProduct.isSaving}
          accessibilityLabel="Current stock"
          placeholder="Current stock"
          placeholderTextColor={themeColors.muted}
          keyboardType={
            addProduct.canOfferPortions ? "decimal-pad" : "number-pad"
          }
          className="p-4 mb-4 font-sans text-lg text-brandBlack-500 bg-white border rounded-lg border-white-600"
        />

        {addProduct.canOfferPortions && (
          <View className="mb-6 gap-4">
            <Text className="font-sans text-sm text-muted">
              Enter stock in {addProduct.unit} units, with up to three decimal
              places.
            </Text>
            <ProductPortionToggle
              value={addProduct.allowsPortions}
              onValueChange={addProduct.setAllowsPortions}
              disabled={addProduct.isSaving}
            />
          </View>
        )}

        {/* Save Button */}
        <Pressable
          onPress={addProduct.handleSaveProduct}
          disabled={
            addProduct.isSaving ||
            addProduct.loadingOptions ||
            !!addProduct.optionsError ||
            !addProduct.categoryOptions.length ||
            !addProduct.unitOptions.length
          }
          className={`py-4 rounded-lg ${addProduct.isSaving ? "bg-primary-300" : "bg-primary-500"}`}
        >
          {addProduct.isSaving ? (
            <ActivityIndicator color={themeColors.white} />
          ) : (
            <Text className="text-lg font-semibold text-center text-white">
              Save Product
            </Text>
          )}
        </Pressable>
      </ScrollView>

      {/* Modals */}
      <ImageSourceBottomSheet
        visible={addProduct.imageSourceOpen}
        onClose={addProduct.closeImageSource}
        onSelect={addProduct.handleSelectImageSource}
      />
      <OptionBottomSheet
        visible={addProduct.categoryOpen}
        title="Select category"
        items={addProduct.categoryOptions}
        selectedId={addProduct.selectedCategory?.id}
        onClose={addProduct.closeCategory}
        onSelect={addProduct.handleSelectCategory}
        keyExtractor={(option) => option.id}
        labelExtractor={(option) => option.name}
        emptyText="No categories available right now."
      />
      <OptionBottomSheet
        visible={addProduct.unitOpen}
        title="Select unit"
        items={addProduct.unitOptions}
        selectedId={addProduct.selectedUnit?.id}
        onClose={addProduct.closeUnit}
        onSelect={addProduct.handleSelectUnit}
        keyExtractor={(option) => option.id}
        labelExtractor={(option) => option.name}
        emptyText="No units available right now."
      />
    </SafeAreaView>
  );
};

export default AddProductScreen;
