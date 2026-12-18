import { View } from "react-native";

import Skeleton from "@/src/components/ui/skeleton/Skeleton";

const PublicMarketsLoadingSkeleton = () => (
  <View className="gap-4">
    {Array.from({ length: 3 }).map((unused, index) => (
      <View
        key={index}
        className="overflow-hidden rounded-lg border border-white-600 bg-white"
      >
        <Skeleton width="100%" height={144} />
        <View className="gap-3 p-3">
          <Skeleton width="75%" height={20} borderRadius={4} />
          <Skeleton width="90%" height={14} borderRadius={4} />
          <Skeleton width="50%" height={14} borderRadius={4} />
        </View>
      </View>
    ))}
  </View>
);

export default PublicMarketsLoadingSkeleton;
