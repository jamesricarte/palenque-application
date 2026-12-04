import React from "react";
import { View } from "react-native";
import Skeleton from "@/src/components/ui/skeleton/Skeleton";

const HomeLoadingSkeleton = () => (
  <View className="pt-5">
    <View className="flex-row gap-5 px-4 pb-4">
      {Array.from({ length: 5 }).map((unused, index) => (
        <Skeleton key={index} width={48} height={48} borderRadius={8} />
      ))}
    </View>
    <View className="h-2 bg-surface" />
    <View className="px-4 py-4">
      <Skeleton width={220} height={20} borderRadius={4} />
      <View className="flex-row gap-3 mt-3">
        <Skeleton width={240} height={180} borderRadius={8} />
        <Skeleton width={240} height={180} borderRadius={8} />
      </View>
    </View>
    <View className="h-2 bg-surface" />
    <View className="px-4 py-4">
      <Skeleton width={240} height={20} borderRadius={4} />
      <View className="flex-row gap-3 mt-3">
        <Skeleton width={170} height={60} borderRadius={6} />
        <Skeleton width={170} height={60} borderRadius={6} />
      </View>
    </View>
    <View className="h-2 bg-surface" />
    <View className="px-4 py-4">
      <Skeleton width={230} height={20} borderRadius={4} />
      <View className="flex-row gap-3 mt-3">
        <View className="flex-1">
          <Skeleton width="100%" height={180} borderRadius={8} />
        </View>
        <View className="flex-1">
          <Skeleton width="100%" height={180} borderRadius={8} />
        </View>
      </View>
    </View>
  </View>
);

export default HomeLoadingSkeleton;
