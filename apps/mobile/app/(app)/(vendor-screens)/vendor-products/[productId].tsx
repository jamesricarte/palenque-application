import { ArrowLeft, CircleAlert, ImageIcon } from "lucide-react-native";
import React from "react";
import { Image, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";

import { themeColors } from "@/src/constants/theme";
import { useVendorProductDetails } from "@/src/features/app/vendor-screens/vendor-products/useVendorProductDetails";
import DeleteProductModal from "@/src/features/app/vendor-screens/vendor-products/components/DeleteProductModal";
import VendorProductLoadingSkeleton from "@/src/features/app/vendor-screens/vendor-products/components/VendorProductLoadingSkeleton";
import {
  withVendorAccess,
  type VendorAccessScreenProps,
} from "@/src/features/app/vendor-tabs/components/withVendorAccess";

const VendorProductDetailsScreen = ({
  accessLoading,
}: VendorAccessScreenProps) => {
  const details = useVendorProductDetails(accessLoading);

  return (
    <SafeAreaView className="flex-1 bg-surface">
      <StatusBar style="dark" />
      <View className="flex-row items-center gap-3 border-b border-border bg-white px-4 py-4">
        <Pressable
          onPress={details.handleBack}
          hitSlop={12}
          accessibilityLabel="Go back"
        >
          <ArrowLeft size={24} color={themeColors.text} />
        </Pressable>
        <Text className="text-lg font-semibold text-ink">Your product</Text>
      </View>
      {details.loading ? (
        <VendorProductLoadingSkeleton />
      ) : details.error ? (
        <View className="flex-1 items-center justify-center px-6">
          <CircleAlert size={38} color={themeColors.muted} />
          <Text
            accessibilityRole="alert"
            className="mt-4 text-center font-sans text-base leading-6 text-muted"
          >
            {details.error}
          </Text>
          <Pressable
            onPress={details.fetchProduct}
            className="mt-5 rounded-lg bg-primary-500 px-6 py-3"
          >
            <Text className="font-medium text-white">Try again</Text>
          </Pressable>
        </View>
      ) : details.product ? (
        <>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerClassName="pb-6"
          >
            {details.product.imageUrl ? (
              <Image
                source={{ uri: details.product.imageUrl }}
                className="h-64 w-full bg-white"
                resizeMode="cover"
                accessibilityLabel={details.product.name}
              />
            ) : (
              <View className="h-64 items-center justify-center bg-white">
                <ImageIcon size={48} color={themeColors.muted} />
                <Text className="mt-3 font-sans text-sm text-muted">
                  No product photo
                </Text>
              </View>
            )}
            <View className="bg-white p-4">
              <View className="mb-3 self-start rounded-full bg-secondary-50 px-3 py-1">
                <Text className="text-xs font-medium text-secondary-600">
                  {details.statusLabel}
                </Text>
              </View>
              <Text className="text-2xl font-semibold text-ink">
                {details.product.name}
              </Text>
              <Text className="mt-2 text-xl font-semibold text-primary-500">
                {details.priceLabel}
              </Text>
              {details.product.description ? (
                <Text className="mt-4 font-sans text-base leading-6 text-muted">
                  {details.product.description}
                </Text>
              ) : null}
            </View>
            <View className="m-4 rounded-lg border border-border bg-white p-4">
              <Text className="mb-4 text-base font-semibold text-ink">
                Product information
              </Text>
              <View className="gap-4">
                <View className="flex-row justify-between gap-4">
                  <Text className="font-sans text-sm text-muted">Category</Text>
                  <Text className="flex-1 text-right font-medium text-sm text-ink">
                    {details.product.category_name}
                  </Text>
                </View>
                <View className="flex-row justify-between gap-4">
                  <Text className="font-sans text-sm text-muted">Price</Text>
                  <Text className="flex-1 text-right font-medium text-sm text-ink">
                    ₱ {Number(details.product.price).toFixed(2)}
                  </Text>
                </View>
                <View className="flex-row justify-between gap-4">
                  <Text className="font-sans text-sm text-muted">Unit</Text>
                  <Text className="flex-1 text-right font-medium text-sm text-ink">
                    {details.product.unit_name}
                  </Text>
                </View>
                <View className="flex-row justify-between gap-4">
                  <Text className="font-sans text-sm text-muted">Stock</Text>
                  <Text className="flex-1 text-right font-medium text-sm text-ink">
                    {details.product.stock} {details.product.unit_name}
                  </Text>
                </View>
                {details.product.allows_portions ? (
                  <View className="flex-row justify-between gap-4">
                    <Text className="font-sans text-sm text-muted">
                      Portion sizes
                    </Text>
                    <Text className="flex-1 text-right font-medium text-sm text-ink">
                      Allowed
                    </Text>
                  </View>
                ) : null}
                <View className="flex-row justify-between gap-4">
                  <Text className="font-sans text-sm text-muted">
                    Listing status
                  </Text>
                  <Text className="flex-1 text-right font-medium text-sm text-ink">
                    {details.product.status === "disabled"
                      ? "Hidden"
                      : details.product.status === "active"
                        ? "Active"
                        : details.statusLabel}
                  </Text>
                </View>
                <View className="flex-row justify-between gap-4">
                  <Text className="font-sans text-sm text-muted">
                    Product ID
                  </Text>
                  <Text className="flex-1 text-right font-medium text-sm text-ink">
                    #{details.product.id}
                  </Text>
                </View>
                <View className="flex-row justify-between gap-4">
                  <Text className="font-sans text-sm text-muted">Added</Text>
                  <Text className="flex-1 text-right font-medium text-sm text-ink">
                    {details.createdLabel}
                  </Text>
                </View>
              </View>
            </View>
            {details.product.status === "suspended" && (
              <Text className="mx-4 font-sans text-sm leading-6 text-muted">
                This product is suspended and cannot be edited or listed. You
                can remove it from your store. Contact support for help with
                your listing.
              </Text>
            )}
            {details.product.status === "deleted" && (
              <Text className="mx-4 font-sans text-sm leading-6 text-muted">
                This product is no longer listed. Retry removal to finish
                cleaning up its photo.
              </Text>
            )}
          </ScrollView>
          {details.canDelete && (
            <View className="flex-row gap-3 border-t border-border bg-white p-4">
              <Pressable
                onPress={details.handleOpenDelete}
                className="flex-1 items-center rounded-lg border border-danger py-4"
              >
                <Text className="font-medium text-danger">
                  {details.product.status === "deleted"
                    ? "Retry removal"
                    : "Delete product"}
                </Text>
              </Pressable>
              {details.canManage && (
                <Pressable
                  onPress={details.handleEdit}
                  className="flex-1 items-center rounded-lg bg-primary-500 py-4"
                >
                  <Text className="font-medium text-white">Edit product</Text>
                </Pressable>
              )}
            </View>
          )}
        </>
      ) : null}

      {/* Modals */}
      {details.product && (
        <DeleteProductModal
          productId={details.product.id}
          productName={details.product.name}
          visible={details.deleteVisible}
          onClose={details.handleCloseDelete}
          onDeleted={details.handleDeleted}
        />
      )}
    </SafeAreaView>
  );
};

export default withVendorAccess(VendorProductDetailsScreen);
