import React from "react";
import { View } from "react-native";
import Skeleton from "@/src/components/ui/skeleton/Skeleton";

const NotificationsLoadingSkeleton = () => {
  return (
    <View>
      {Array.from({ length: 3 }).map((unused, index) => (
        <View
          key={index}
          className="flex-row gap-3 border-b border-border bg-white px-4 py-4"
        >
          <Skeleton width={40} height={40} borderRadius={999} />

          <View className="flex-1 gap-3">
            <Skeleton width={140} height={16} borderRadius={999} />
            <Skeleton width="82%" height={12} borderRadius={999} />
            <Skeleton width={100} height={10} borderRadius={999} />
          </View>
        </View>
      ))}
    </View>
  );
};

export default NotificationsLoadingSkeleton;
