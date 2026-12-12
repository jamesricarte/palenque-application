import { Ionicons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { themeColors } from "@/src/constants/theme";
import { OrderingHeader } from "@/src/features/app/ordering/components/OrderingHeader";
import { QuantityStepper } from "@/src/features/app/ordering/components/QuantityStepper";
import { formatMoney } from "@/src/features/app/ordering/pricing";
import { PortionSelector } from "@/src/features/app/products/components/PortionSelector";
import ProductDetailsLoadingSkeleton from "@/src/features/app/products/components/ProductDetailsLoadingSkeleton";
import { useProductDetails } from "@/src/features/app/products/useProductDetails";

const ProductDetailsScreen = () => {
  const details = useProductDetails();

  return (
    <SafeAreaView className="flex-1 bg-white">
      <StatusBar style="dark" />
      <OrderingHeader
        compact
        title="Product Details"
        onBack={details.handleBack}
        action={
          <Pressable
            accessibilityLabel={`My cart, ${details.cartCount} items`}
            accessibilityRole="button"
            className="relative h-11 w-11 items-center justify-center"
            onPress={details.handleOpenCart}
          >
            <Ionicons name="bag-outline" size={26} color={themeColors.text} />
            {details.cartCount > 0 ? (
              <View className="absolute -right-1 -top-1 min-w-[18px] items-center rounded-full bg-primary-500 px-1">
                <Text className="text-[11px] font-semibold leading-[18px] text-white">
                  {details.cartCount > 99 ? "99+" : details.cartCount}
                </Text>
              </View>
            ) : null}
          </Pressable>
        }
      />
      {details.isLoading ? (
        <ProductDetailsLoadingSkeleton />
      ) : details.product ? (
        <KeyboardAvoidingView
          className="flex-1"
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView
            className="flex-1"
            contentContainerClassName="pb-5"
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View className="gap-3 px-4 pb-5 pt-2">
              {details.productImage ? (
                <Image
                  accessibilityLabel={details.product.name}
                  className="h-[250px] w-full rounded-lg bg-surface"
                  resizeMode="cover"
                  source={{ uri: details.productImage }}
                />
              ) : (
                <View className="h-[250px] w-full items-center justify-center rounded-lg bg-surface">
                  <Ionicons
                    name="image-outline"
                    size={36}
                    color={themeColors.muted}
                  />
                </View>
              )}

              <View className="flex-row items-start justify-between gap-3">
                <View className="min-w-0 flex-1">
                  <Text
                    accessibilityRole="header"
                    className="text-xl font-bold text-ink"
                  >
                    {details.product.name}
                  </Text>
                  <Text className="text-lg font-medium text-muted">
                    <Text className="font-bold text-primary-500">
                      {formatMoney(details.basePrice)}
                    </Text>
                    {"/"}
                    {details.priceUnit}
                  </Text>
                </View>
                <View
                  className={`rounded-full px-2.5 py-1 ${details.isAvailable ? "bg-secondary-500" : "bg-surface"}`}
                >
                  <Text
                    className={`text-[12px] font-semibold ${details.isAvailable ? "text-white" : "text-muted"}`}
                  >
                    {details.isAvailable ? "Available" : "Unavailable"}
                  </Text>
                </View>
              </View>

              {details.canViewVendor ? (
                <Pressable
                  accessibilityLabel={`View ${details.vendorName}`}
                  accessibilityRole="link"
                  onPress={details.handleOpenVendor}
                  className="flex-row items-center gap-3 rounded-lg border border-border p-4"
                >
                  {details.vendorImage ? (
                    <Image
                      className="h-8 w-8 rounded-full bg-surface"
                      source={{ uri: details.vendorImage }}
                    />
                  ) : (
                    <View className="h-8 w-8 items-center justify-center rounded-full bg-secondary-100">
                      <Text className="text-sm font-semibold text-secondary-500">
                        {details.vendorInitials}
                      </Text>
                    </View>
                  )}
                  <View className="flex-1">
                    <Text className="text-lg font-semibold text-ink">
                      {details.vendorName}
                    </Text>
                    {details.vendorMarket ? (
                      <Text className="font-sans text-sm text-muted">
                        {details.vendorMarket}
                      </Text>
                    ) : null}
                    {details.vendorDescription ? (
                      <Text
                        className="mt-1 font-sans text-sm leading-5 text-muted"
                        numberOfLines={2}
                      >
                        {details.vendorDescription}
                      </Text>
                    ) : null}
                  </View>
                  <Ionicons
                    name="chevron-forward"
                    size={16}
                    color={themeColors.muted}
                  />
                </Pressable>
              ) : null}
            </View>

            <View className="h-2 bg-surface" />
            <View className="gap-3 px-4 pt-4">
              {details.product.description?.trim() ? (
                <View>
                  <Text
                    accessibilityRole="header"
                    className="mb-3 text-xl font-semibold text-ink"
                  >
                    Product Description
                  </Text>
                  <Text className="font-sans text-base leading-6 text-muted">
                    {details.product.description}
                  </Text>
                </View>
              ) : null}
              <View
                className={`gap-3 ${details.allowsPortions ? "rounded-lg border border-border px-4 pb-2 pt-4" : ""}`}
              >
                {details.allowsPortions ? (
                  <PortionSelector
                    choice={details.portionChoice}
                    customGrams={details.customGrams}
                    disabled={details.isAdding}
                    error={details.portionError}
                    onChangeGrams={details.changeCustomGrams}
                    onSelect={details.selectPortion}
                    portionPrice={details.portionPrice}
                  />
                ) : null}
                <View className="flex-row items-center justify-between gap-3 border-t border-border">
                  <Text className="text-lg font-semibold text-ink">
                    Quantity
                  </Text>
                  <QuantityStepper
                    quantity={details.quantity}
                    onDecrease={() => details.changeQuantity(-1)}
                    onIncrease={() => details.changeQuantity(1)}
                    decreaseDisabled={details.quantity <= 1 || details.isAdding}
                    increaseDisabled={
                      !details.canPurchase ||
                      details.quantity >= details.quantityLimit ||
                      details.isAdding
                    }
                  />
                </View>
              </View>
              {details.quantityError ? (
                <Text
                  accessibilityRole="alert"
                  className="font-sans text-sm text-danger"
                >
                  {details.quantityError}
                </Text>
              ) : null}
              {details.allowsPortions ? (
                <Text className="font-sans text-base leading-6 text-muted">
                  Final weight is confirmed when the vendor weighs your order.
                </Text>
              ) : null}
            </View>
          </ScrollView>

          <View className="gap-2 bg-white px-4 py-5">
            {details.addError ? (
              <Text
                accessibilityRole="alert"
                className="font-sans text-sm text-danger"
              >
                {details.addError}
              </Text>
            ) : null}
            <View className="flex-row items-center gap-4">
              <View>
                <Text className="font-sans text-sm text-muted">Subtotal</Text>
                <Text className="text-lg font-bold text-ink">
                  {formatMoney(details.subtotal)}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{
                  busy: details.isAdding,
                  disabled: !details.canPurchase || details.isAdding,
                }}
                className={`min-h-14 min-w-[120px] flex-1 items-center justify-center rounded-md bg-primary-500 px-4 py-4 ${!details.canPurchase || details.isAdding ? "opacity-60" : ""}`}
                disabled={!details.canPurchase || details.isAdding}
                onPress={details.handleAddToCart}
              >
                {details.isAdding ? (
                  <ActivityIndicator size="small" color={themeColors.white} />
                ) : (
                  <Text className="text-lg font-semibold text-white">
                    Add to Cart
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      ) : (
        <View className="flex-1 items-center justify-center gap-3 px-10">
          <Text className="text-center text-base font-semibold text-ink">
            {details.loadError
              ? "Couldn’t load this product"
              : "Product unavailable"}
          </Text>
          <Pressable
            accessibilityRole="button"
            className="min-h-11 justify-center px-4"
            onPress={
              details.loadError ? details.handleRetry : details.handleBack
            }
          >
            <Text className="font-medium text-primary-500">
              {details.loadError ? "Try again" : "Go back"}
            </Text>
          </Pressable>
        </View>
      )}
    </SafeAreaView>
  );
};

export default ProductDetailsScreen;
