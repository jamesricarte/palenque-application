import { ArrowLeft, Banknote, CreditCard } from "lucide-react-native";
import { themeColors } from "@/src/constants/theme";
import React from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";

import { getPickupWindowLabel } from "@/src/features/app/checkout/pickupWindows";
import { formatPickupDate } from "@/src/features/app/orders/orderPresentation";
import { useOrderDetails } from "@/src/features/app/orders/useOrderDetails";

const OrderDetailsScreen = () => {
  const { orderDetails, loading, errorMessage, handleBack } = useOrderDetails();

  const renderPaymentIcon = () => {
    if (orderDetails?.paymentMethodLabel.startsWith("Cash")) {
      return <Banknote size={20} color={themeColors.text} />;
    }

    return <CreditCard size={18} color={themeColors.text} />;
  };

  return (
    <SafeAreaView className="flex-1 bg-surface">
      <StatusBar style="dark" />

      <View className="flex-row items-center px-4 pt-2 pb-5 border-b border-white-600 bg-white">
        <Pressable onPress={handleBack} className="mr-3" hitSlop={10}>
          <ArrowLeft size={24} color={themeColors.text} />
        </Pressable>

        <Text className="text-xl font-bold text-brandBlack-500">
          Order Details
        </Text>
      </View>

      {loading ? (
        <View className="items-center justify-center flex-1 px-4">
          <ActivityIndicator size="large" color={themeColors.primary} />

          <View className="w-full gap-4 mt-8">
            <View className="h-28 rounded-lg bg-surface" />
            <View className="h-24 rounded-lg bg-surface" />
            <View className="h-56 rounded-lg bg-surface" />
          </View>
        </View>
      ) : !orderDetails ? (
        <View className="items-center justify-center flex-1 px-8">
          <Text className="text-lg font-medium text-brandBlack-500">
            Order not found
          </Text>
          <Text className="font-sans mt-2 text-center text-white-700">
            {errorMessage || "We couldn't load this order right now."}
          </Text>
        </View>
      ) : (
        <ScrollView
          className="flex-1"
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingTop: 18,
            paddingBottom: 40,
          }}
          showsVerticalScrollIndicator={false}
        >
          <View className="mb-4 p-4 rounded-lg bg-white border border-white-600">
            <Text className="mb-3 text-xl font-semibold text-brandBlack-500">
              Order Information
            </Text>

            <Text className="text-lg font-medium text-brandBlack-500">
              Order #{orderDetails.orderNumber}
            </Text>
            <Text className="font-sans text-lg text-brandBlack-500">
              {orderDetails.createdAtLabel}
            </Text>
            <Text className="font-sans text-lg text-secondary-500">
              Status: {orderDetails.statusMessage}
            </Text>
          </View>

          <View className="mb-4 p-4 rounded-lg bg-white border border-white-600">
            <Text className="mb-3 text-xl font-semibold text-brandBlack-500">
              {orderDetails.fulfillment === "pickup"
                ? "Pickup location"
                : "Delivery address"}
            </Text>

            {orderDetails.pickupDate ? (
              <Text className="mb-2 font-sans text-base text-white-700">
                Pickup date · {formatPickupDate(orderDetails.pickupDate)}{orderDetails.pickupWindow ? ` · ${getPickupWindowLabel(orderDetails.pickupWindow)}` : ""}
              </Text>
            ) : null}

            {orderDetails.fulfillment === "pickup" ? (
              <Text className="font-sans text-lg text-brandBlack-500">
                {orderDetails.pickupMarketName ??
                  orderDetails.vendorNameSnapshot ??
                  orderDetails.vendorGroups[0]?.vendorName ??
                  "Vendor stall"}
              </Text>
            ) : orderDetails.deliveryAddress ? (
              <>
                <Text className="font-sans text-lg text-brandBlack-500">
                  {orderDetails.deliveryAddress.fullName}
                </Text>
                <Text className="font-sans text-lg text-brandBlack-500">
                  {orderDetails.deliveryAddress.streetAddress}
                </Text>
                <Text className="font-sans text-lg text-brandBlack-500">
                  {orderDetails.deliveryAddress.locality}
                </Text>
                <Text className="font-sans text-lg text-brandBlack-500">
                  {orderDetails.deliveryAddress.phone}
                </Text>
              </>
            ) : (
              <Text className="font-sans text-lg text-white-700">
                Delivery address unavailable
              </Text>
            )}
          </View>

          <View>
            <Text className="mb-3 text-[18px] font-semibold text-brandBlack-500">
              Order Summary
            </Text>

            <View className="gap-6">
              {orderDetails.vendorGroups.map((group) => (
                <View key={group.id}>
                  <View className="flex-row items-center gap-2 mb-3">
                    {group.vendorImage ? (
                      <Image
                        source={{ uri: group.vendorImage }}
                        className="w-8 h-8 rounded-full"
                        resizeMode="cover"
                      />
                    ) : (
                      <View className="items-center justify-center w-8 h-8 rounded-full bg-surface">
                        <Text className="text-[12px] font-semibold text-brandBlack-500">
                          {group.vendorInitials}
                        </Text>
                      </View>
                    )}

                    <Text className="font-sans text-lg text-brandBlack-500">
                      {group.vendorName}
                    </Text>
                  </View>

                  <View className="gap-4">
                    {group.items.map((item) => (
                      <View key={item.id} className="flex-row items-center">
                        {item.image ? (
                          <Image
                            source={{ uri: item.image }}
                            className="w-[52px] h-[52px] rounded-lg"
                            resizeMode="cover"
                          />
                        ) : (
                          <View className="w-[52px] h-[52px] rounded-lg bg-surface" />
                        )}

                        <View className="flex-1 ml-3">
                          <Text className="font-sans text-[16px] text-brandBlack-500">
                            {item.name}
                          </Text>
                          <Text className="font-sans text-[13px] text-white-700">
                            {item.unitLabel}
                          </Text>
                          <Text className="font-sans mt-1 text-[16px] text-primary-500">
                            {item.priceLabel}
                          </Text>
                        </View>

                        <Text className="font-sans text-[16px] text-brandBlack-500">
                          Qty:{item.quantity}
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>
              ))}
            </View>
          </View>

          <View className="h-[1px] bg-surface my-6" />

          <View className="gap-3">
            <View className="flex-row justify-between">
              <Text className="font-sans text-lg text-brandBlack-500">
                Subtotal:
              </Text>
              <Text className="font-sans text-lg text-primary-500">
                {orderDetails.subtotalLabel}
              </Text>
            </View>

            {orderDetails.fulfillment === "delivery" ? (
              <View className="flex-row justify-between">
                <Text className="font-sans text-lg text-brandBlack-500">
                  Delivery Fee:
                </Text>
                <Text className="font-sans text-lg text-primary-500">
                  {orderDetails.deliveryFeeLabel}
                </Text>
              </View>
            ) : null}

            <View className="h-[1px] bg-surface" />

            <View className="flex-row justify-between">
              <Text className="text-lg font-semibold text-brandBlack-500">
                Total Amount:
              </Text>
              <Text className="text-lg font-semibold text-primary-500">
                {orderDetails.totalAmountLabel}
              </Text>
            </View>
          </View>

          <View className="mt-8">
            <Text className="mb-3 text-xl font-semibold text-brandBlack-500">
              Payment Method
            </Text>

            <View className="flex-row items-center px-4 py-4 border rounded-lg border-white-600">
              {renderPaymentIcon()}
              <Text className="font-sans ml-3 text-lg text-brandBlack-500">
                {orderDetails.paymentMethodLabel}
              </Text>
            </View>
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
};

export default OrderDetailsScreen;
