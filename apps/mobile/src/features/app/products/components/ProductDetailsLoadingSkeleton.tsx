import { View } from "react-native";

import Skeleton from "@/src/components/ui/skeleton/Skeleton";

const ProductDetailsLoadingSkeleton = () => {
  return (
    <View className="flex-1">
      <View className="gap-3 px-4 pb-5 pt-2">
        <Skeleton width="100%" height={250} borderRadius={8} />
        <View className="flex-row items-start justify-between">
          <Skeleton width="54%" height={24} borderRadius={8} />
          <Skeleton width={72} height={22} borderRadius={999} />
        </View>
        <Skeleton width={104} height={18} borderRadius={8} />
        <Skeleton width="78%" height={18} borderRadius={8} />
        <Skeleton width="100%" height={56} borderRadius={8} />
      </View>

      <View className="h-2 bg-surface" />
      <View className="gap-3 px-4 pt-4">
        <Skeleton width={90} height={18} borderRadius={8} />
        <Skeleton width="100%" height={48} borderRadius={8} />
        <View className="flex-row items-center justify-between">
          <Skeleton width={74} height={18} borderRadius={8} />
          <Skeleton width={116} height={44} borderRadius={8} />
        </View>
      </View>

      <View className="mt-auto flex-row items-center gap-4 border-t border-border px-4 py-5">
        <Skeleton width={62} height={36} borderRadius={8} />
        <View className="flex-1">
          <Skeleton width="100%" height={56} borderRadius={8} />
        </View>
      </View>
    </View>
  );
};

export default ProductDetailsLoadingSkeleton;
