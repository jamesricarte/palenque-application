import { ArrowLeft, FileText } from "lucide-react-native";
import { themeColors } from "@/src/constants/theme";
import {
  View,
  Text,
  Image,
  Pressable,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import React from "react";
import { StatusBar } from "expo-status-bar";

import { useVendorApplication } from "@/src/features/app/vendor-application/useVendorApplication";
import { SafeAreaView } from "react-native-safe-area-context";

const VendorApplicationScreen = () => {
  const application = useVendorApplication();

  return (
    <SafeAreaView className="flex-1 bg-surface">
      <StatusBar style="dark" />

      {/* Header */}
      <View className="flex-row items-center px-4 py-4 border-b border-white-600 bg-white">
        <Pressable onPress={application.handleBack} className="pr-3">
          <ArrowLeft size={22} color={themeColors.text} />
        </Pressable>

        <Text className="text-lg font-semibold text-brandBlack-500">
          Vendor Application
        </Text>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}
      >
        {application.loading ? (
          <View className="pt-6">
            <ActivityIndicator size="large" color="black" />
          </View>
        ) : application.error ? (
          <View className="gap-4 px-4 pt-6">
            <Text className="font-sans text-base text-white-700">
              We couldn’t load your application. Please try again.
            </Text>
            <Pressable
              onPress={application.retry}
              className="rounded-lg bg-primary-500 py-4"
            >
              <Text className="text-center text-lg font-semibold text-white">
                Try again
              </Text>
            </Pressable>
          </View>
        ) : application.existingApplication && application.status ? (
          <View className="px-4 pt-6">
            {/* Title */}
            <View className="mb-8">
              <Text className="text-2xl font-bold text-brandBlack-500">
                Application Overview
              </Text>
              <Text className="font-sans mt-2 text-base text-secondary-500">
                You already have an existing vendor application in our system.
              </Text>
            </View>

            {/* Status Card */}
            <View className="mb-4 overflow-hidden bg-white border rounded-lg border-white-600">
              <View className="px-4 py-3 border-b border-white-600 bg-white">
                <Text className="text-base font-semibold text-brandBlack-500">
                  Application Status
                </Text>
              </View>

              <View className="px-4 py-4">
                <View className="flex-row items-center gap-3">
                  <View className="items-center justify-center w-12 h-12 rounded-full bg-primary-50">
                    <FileText size={24} color={themeColors.primary} />
                  </View>

                  <View className="flex-1">
                    <Text className="text-base font-semibold capitalize text-brandBlack-500">
                      {application.existingApplication.status}
                    </Text>
                    <Text className="font-sans mt-1 text-base text-white-700">
                      {application.status.message}
                    </Text>
                    {application.existingApplication.status === "rejected" &&
                      application.existingApplication.rejected_reason && (
                        <Text className="font-sans mt-1 text-base text-white-700">
                          {application.existingApplication.rejected_reason}
                        </Text>
                      )}
                  </View>
                </View>
              </View>
            </View>

            {/* Submitted Details */}
            <View className="mb-4 overflow-hidden bg-white border rounded-lg border-white-600">
              <View className="px-4 py-3 border-b border-white-600 bg-white">
                <Text className="text-base font-semibold text-brandBlack-500">
                  Submitted Details
                </Text>
              </View>

              <View className="px-4 py-4">
                <View className="mb-4">
                  <Text className="mb-1 text-base font-semibold text-brandBlack-500">
                    Market Location
                  </Text>
                  <Text className="font-sans text-base text-white-700">
                    {application.existingApplication.markets?.name ||
                      "Not provided"}
                  </Text>
                </View>

                <View className="h-[1px] mb-4 bg-surface" />

                <View>
                  <Text className="mb-1 text-base font-semibold text-brandBlack-500">
                    Short Description
                  </Text>
                  <Text className="font-sans text-base leading-6 text-white-700">
                    {application.existingApplication.description ||
                      "Not provided"}
                  </Text>
                </View>
              </View>
            </View>

            {/* Information Card */}
            {application.status.nextSteps.length > 0 && (
              <View className="mb-8 overflow-hidden bg-white border rounded-lg border-white-600">
                <View className="px-4 py-3 border-b border-white-600 bg-white">
                  <Text className="text-base font-semibold text-brandBlack-500">
                    What happens next
                  </Text>
                </View>

                <View className="gap-3 px-4 py-4">
                  {application.status.nextSteps.map((step) => (
                    <View key={step} className="flex-row">
                      <Text className="font-sans mr-2 text-white-700">•</Text>
                      <Text className="font-sans flex-1 text-white-700">
                        {step}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            )}
          </View>
        ) : application.requestedApplicationUnavailable ? (
          <View className="items-center px-4 py-10">
            <Text className="text-center font-sans text-base text-muted">
              This vendor application is no longer available.
            </Text>
          </View>
        ) : (
          <View className="px-4 pt-6">
            {/* Title */}
            <Text className="mb-4 text-2xl font-bold text-brandBlack-500">
              Become a Vendor
            </Text>

            {/* Hero Image */}
            <View className="mb-3 overflow-hidden rounded-lg bg-surface">
              <Image
                source={application.heroImageSource}
                className="w-full h-[170px]"
                resizeMode="cover"
              />
            </View>

            {/* Description */}
            <Text className="font-sans mb-6 text-base text-secondary-500">
              Join our digital marketplace and connect with nearby customers
              looking for fresh products.
            </Text>

            {/* Benefits */}
            <Text className="mb-3 text-xl font-semibold text-brandBlack-500">
              Partnership Benefits
            </Text>

            <View className="gap-2 mb-8">
              <View className="flex-row">
                <Text className="font-sans mr-2 text-white-700">•</Text>
                <Text className="font-sans text-white-700">
                  Accept orders through the app
                </Text>
              </View>

              <View className="flex-row">
                <Text className="font-sans mr-2 text-white-700">•</Text>
                <Text className="font-sans text-white-700">
                  Reach nearby customers
                </Text>
              </View>

              <View className="flex-row">
                <Text className="font-sans mr-2 text-white-700">•</Text>
                <Text className="font-sans text-white-700">
                  Increase daily sales
                </Text>
              </View>
            </View>

            {/* CTA Button */}
            <Pressable
              onPress={application.handleStartApplication}
              className="py-4 rounded-lg bg-primary-500"
            >
              <Text className="text-lg font-semibold text-center text-white">
                Start Application
              </Text>
            </Pressable>

            <Text className="font-sans mt-4 text-center text-white-700">
              Our team will contact you within 24–48 hours.
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

export default VendorApplicationScreen;
