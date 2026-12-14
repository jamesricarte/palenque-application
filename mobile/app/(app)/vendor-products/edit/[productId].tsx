import React from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";

import { themeColors } from "@/src/constants/theme";
import { OptionBottomSheet } from "@/src/components/ui/OptionBottomSheet";
import { ImageSourceBottomSheet } from "@/src/components/ui/ImageSourceBottomSheet";
import { ProductPortionToggle } from "@/src/features/app/vendor-products/components/ProductPortionToggle";
import { useEditVendorProduct } from "@/src/features/app/vendor-products/edit/useEditVendorProduct";
import VendorProductLoadingSkeleton from "@/src/features/app/vendor-products/components/VendorProductLoadingSkeleton";

const EditVendorProductScreen = () => {
  const edit = useEditVendorProduct();

  return (
    <SafeAreaView className="flex-1 bg-surface">
      <StatusBar style="dark" />
      <View className="flex-row items-center gap-3 border-b border-border bg-white px-4 py-4">
        <Pressable
          onPress={edit.handleBack}
          disabled={edit.saving}
          hitSlop={12}
          accessibilityLabel="Cancel editing"
        >
          <Ionicons name="arrow-back" size={24} color={themeColors.text} />
        </Pressable>
        <Text className="text-lg font-semibold text-ink">Edit product</Text>
      </View>
      {edit.loading ? (
        <VendorProductLoadingSkeleton />
      ) : edit.loadError ? (
        <View className="flex-1 items-center justify-center px-6">
          <Text
            accessibilityRole="alert"
            className="text-center font-sans text-base leading-6 text-muted"
          >
            {edit.loadError}
          </Text>
          <Pressable
            onPress={edit.fetchProduct}
            className="mt-5 rounded-lg bg-primary-500 px-6 py-3"
          >
            <Text className="font-medium text-white">Try again</Text>
          </Pressable>
        </View>
      ) : !edit.canManage ? (
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-center font-sans text-base leading-6 text-muted">
            This product cannot be edited. Suspended listings need to be
            reviewed before you can make changes.
          </Text>
        </View>
      ) : (
        <KeyboardAvoidingView
          className="flex-1"
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerClassName="gap-4 p-4 pb-8"
          >
            <View className="rounded-lg border border-border bg-white p-4">
              <Text className="mb-3 text-base font-semibold text-ink">
                Product photo
              </Text>
              <View className="overflow-hidden rounded-lg bg-surface">
                {edit.imageUri ? (
                  <Image
                    source={{ uri: edit.imageUri }}
                    className="h-48 w-full"
                    resizeMode="cover"
                  />
                ) : (
                  <View className="h-48 items-center justify-center">
                    <Ionicons
                      name="image-outline"
                      size={40}
                      color={themeColors.muted}
                    />
                  </View>
                )}
              </View>
              {edit.pendingImage ? (
                <View className="mt-3 flex-row items-center justify-between gap-3">
                  <Text className="flex-1 font-sans text-sm text-muted">
                    Use this photo?
                  </Text>
                  <Pressable
                    onPress={edit.handleCancelImage}
                    className="h-11 w-11 items-center justify-center rounded-full border border-border"
                    accessibilityLabel="Cancel photo preview"
                  >
                    <Ionicons
                      name="close"
                      size={22}
                      color={themeColors.muted}
                    />
                  </Pressable>
                  <Pressable
                    onPress={edit.handleApproveImage}
                    className="h-11 w-11 items-center justify-center rounded-full bg-secondary-500"
                    accessibilityLabel="Approve product photo"
                  >
                    <Ionicons
                      name="checkmark"
                      size={22}
                      color={themeColors.white}
                    />
                  </Pressable>
                </View>
              ) : (
                <View className="mt-3 flex-row flex-wrap items-center justify-between gap-3">
                  <Pressable
                    onPress={edit.handlePickImage}
                    disabled={edit.saving}
                    className="py-2"
                  >
                    <Text className="text-sm font-medium text-primary-500">
                      Choose a new photo
                    </Text>
                  </Pressable>
                  {edit.approvedImage && (
                    <Pressable
                      onPress={edit.handleRestoreImage}
                      disabled={edit.saving}
                      className="py-2"
                    >
                      <Text className="font-sans text-sm text-muted">
                        Keep original
                      </Text>
                    </Pressable>
                  )}
                </View>
              )}
              <Text className="mt-2 font-sans text-xs leading-5 text-muted">
                JPEG, PNG, or WebP. Up to 5 MB.
              </Text>
            </View>
            <View className="gap-4 rounded-lg border border-border bg-white p-4">
              <Text className="text-base font-semibold text-ink">
                Product information
              </Text>
              <View>
                <Text className="mb-2 text-sm font-medium text-ink">Name</Text>
                <TextInput
                  value={edit.form.name}
                  onChangeText={edit.handleNameChange}
                  editable={!edit.saving}
                  maxLength={120}
                  placeholder="Product name"
                  placeholderTextColor={themeColors.muted}
                  className="rounded-lg border border-border px-4 py-3 font-sans text-base text-ink"
                />
              </View>
              <View>
                <Text className="mb-2 text-sm font-medium text-ink">
                  Product description (optional)
                </Text>
                <TextInput
                  accessibilityLabel="Product description (optional)"
                  value={edit.form.description}
                  onChangeText={edit.handleDescriptionChange}
                  editable={!edit.saving}
                  maxLength={1000}
                  multiline
                  textAlignVertical="top"
                  placeholder="Describe what you’re selling"
                  placeholderTextColor={themeColors.muted}
                  className="min-h-24 rounded-lg border border-border px-4 py-3 font-sans text-base text-ink"
                />
              </View>
              <View className="z-30">
                <Text className="mb-2 text-sm font-medium text-ink">
                  Category
                </Text>
                <Pressable
                  onPress={edit.handleToggleCategory}
                  disabled={edit.saving}
                  accessibilityRole="button"
                  accessibilityState={{ expanded: edit.categoryOpen }}
                  className="flex-row items-center justify-between rounded-lg border border-border px-4 py-3"
                >
                  <Text className="font-sans text-base text-ink">
                    {edit.selectedCategory?.name || "Choose a category"}
                  </Text>
                  <Ionicons
                    name="chevron-down"
                    size={20}
                    color={themeColors.muted}
                  />
                </Pressable>
              </View>
              <View>
                <Text className="mb-2 text-sm font-medium text-ink">
                  Price (₱)
                </Text>
                <TextInput
                  value={edit.form.price}
                  onChangeText={edit.handlePriceChange}
                  editable={!edit.saving}
                  keyboardType="decimal-pad"
                  placeholder="0.00"
                  placeholderTextColor={themeColors.muted}
                  className="rounded-lg border border-border px-4 py-3 font-sans text-base text-ink"
                />
              </View>
              <View className="z-20">
                <Text className="mb-2 text-sm font-medium text-ink">Unit</Text>
                <Pressable
                  onPress={edit.handleToggleUnit}
                  disabled={edit.saving}
                  accessibilityRole="button"
                  accessibilityState={{ expanded: edit.unitOpen }}
                  className="flex-row items-center justify-between rounded-lg border border-border px-4 py-3"
                >
                  <Text className="font-sans text-base text-ink">
                    {edit.selectedUnit?.name || "Choose a unit"}
                  </Text>
                  <Ionicons
                    name="chevron-down"
                    size={20}
                    color={themeColors.muted}
                  />
                </Pressable>
              </View>
              <View>
                <Text className="mb-2 text-sm font-medium text-ink">Stock</Text>
                <TextInput
                  value={edit.form.stock}
                  onChangeText={edit.handleStockChange}
                  editable={!edit.saving}
                  keyboardType={
                    edit.canOfferPortions ? "decimal-pad" : "number-pad"
                  }
                  placeholder="0"
                  placeholderTextColor={themeColors.muted}
                  className="rounded-lg border border-border px-4 py-3 font-sans text-base text-ink"
                />
                <Text className="mt-2 font-sans text-xs leading-5 text-muted">
                  {edit.canOfferPortions
                    ? `Enter stock in ${edit.selectedUnit?.name} units, with up to three decimal places.`
                    : "Use 0 when the product is out of stock."}
                </Text>
              </View>
            </View>
            {edit.canOfferPortions && (
              <ProductPortionToggle
                value={edit.form.allowsPortions}
                onValueChange={edit.handlePortionsChange}
                disabled={edit.saving}
              />
            )}
            <View className="flex-row items-center gap-4 rounded-lg border border-border bg-white p-4">
              <View className="flex-1">
                <Text className="text-base font-semibold text-ink">
                  Show in your store
                </Text>
                <Text className="mt-1 font-sans text-sm leading-5 text-muted">
                  {edit.form.status === "active"
                    ? "Customers can find this product while it is in stock."
                    : "Hidden from customers until you turn it back on."}
                </Text>
              </View>
              <Switch
                value={edit.form.status === "active"}
                onValueChange={edit.handleStatusChange}
                disabled={edit.saving}
                accessibilityLabel="Show product in store"
                trackColor={{
                  false: themeColors.border,
                  true: themeColors.secondary,
                }}
                thumbColor={themeColors.white}
                ios_backgroundColor={themeColors.border}
              />
            </View>
            {edit.error || edit.validationMessage ? (
              <Text
                accessibilityRole="alert"
                className="font-sans text-sm leading-6 text-danger"
              >
                {edit.error || edit.validationMessage}
              </Text>
            ) : null}
            {!edit.hasChanges && (
              <Text className="text-center font-sans text-sm text-muted">
                Make a change to enable saving.
              </Text>
            )}
          </ScrollView>
          <View className="flex-row gap-3 border-t border-border bg-white p-4">
            <Pressable
              onPress={edit.handleBack}
              disabled={edit.saving}
              className="flex-1 items-center rounded-lg border border-border py-4"
            >
              <Text className="font-medium text-ink">Cancel</Text>
            </Pressable>
            <Pressable
              onPress={edit.handleSave}
              disabled={!edit.canSave}
              className={`flex-1 items-center rounded-lg bg-primary-500 py-4 ${!edit.canSave ? "opacity-50" : ""}`}
            >
              {edit.saving ? (
                <ActivityIndicator color={themeColors.white} />
              ) : (
                <Text className="font-medium text-white">Save changes</Text>
              )}
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      )}
      {/* Modals */}
      <ImageSourceBottomSheet
        visible={edit.imageSourceOpen}
        onClose={edit.closeImageSource}
        onSelect={edit.handleSelectImageSource}
      />
      <OptionBottomSheet
        visible={edit.categoryOpen && !edit.saving}
        title="Select category"
        items={edit.categories}
        selectedId={edit.selectedCategory?.id}
        onClose={edit.handleToggleCategory}
        onSelect={edit.handleSelectCategory}
        keyExtractor={(category) => category.id}
        labelExtractor={(category) => category.name}
        emptyText="No categories are available."
      />
      <OptionBottomSheet
        visible={edit.unitOpen && !edit.saving}
        title="Select unit"
        items={edit.units}
        selectedId={edit.selectedUnit?.id}
        onClose={edit.handleToggleUnit}
        onSelect={edit.handleSelectUnit}
        keyExtractor={(unit) => unit.id}
        labelExtractor={(unit) => unit.name}
        emptyText="No units are available."
      />
    </SafeAreaView>
  );
};

export default EditVendorProductScreen;
