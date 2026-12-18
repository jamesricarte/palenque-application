import React from "react";
import { View } from "react-native";
import Skeleton from "@/src/components/ui/skeleton/Skeleton";

const HomeLoadingSkeleton = () => (
  <View className="pt-5">
    <View className="flex-row gap-5 px-4 pb-4">
      {Array.from({ length: 5 }).map((unused, index) => (
        <Skeleton key={index} width={56} height={56} borderRadius={8} />
      ))}
    </View>
    <View className="h-2 bg-surface" />
    <View className="px-4 py-4">
      <Skeleton width={220} height={20} borderRadius={4} />
      <View className="flex-row gap-3 mt-3">
        <Skeleton width={256} height={180} borderRadius={8} />
        <Skeleton width={256} height={180} borderRadius={8} />
      </View>
    </View>
    <View className="h-2 bg-surface" />
    <View className="px-4 py-4">
      <Skeleton width={240} height={20} borderRadius={4} />
      <View className="flex-row gap-3 mt-3">
        <Skeleton width={228} height={74} borderRadius={8} />
        <Skeleton width={228} height={74} borderRadius={8} />
      </View>
    </View>
    <View className="h-2 bg-surface" />
    <View className="px-4 py-4">
      <Skeleton width={230} height={20} borderRadius={4} />
      <View className="mt-3 gap-3">
        {Array.from({ length: 3 }).map((unused, index) => (
          <View key={index} className="flex-row gap-3">
            <Skeleton width={80} height={80} borderRadius={8} />
            <View className="flex-1 gap-2">
              <Skeleton width="70%" height={16} borderRadius={4} />
              <Skeleton width="50%" height={16} borderRadius={4} />
              <Skeleton width="60%" height={12} borderRadius={4} />
            </View>
          </View>
        ))}
      </View>
    </View>
  </View>
);

export default HomeLoadingSkeleton;
