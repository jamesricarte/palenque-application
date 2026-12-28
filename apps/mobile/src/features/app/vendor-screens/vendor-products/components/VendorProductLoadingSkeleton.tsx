import React from "react";
import { View } from "react-native";

import Skeleton from "@/src/components/ui/skeleton/Skeleton";

const VendorProductLoadingSkeleton = () => (
  <View className="gap-5 p-4">
    <Skeleton width="100%" height={220} borderRadius={8} />
    <Skeleton width="75%" height={28} borderRadius={8} />
    <Skeleton width="45%" height={22} borderRadius={8} />
    <Skeleton width="100%" height={170} borderRadius={8} />
  </View>
);

export default VendorProductLoadingSkeleton;
