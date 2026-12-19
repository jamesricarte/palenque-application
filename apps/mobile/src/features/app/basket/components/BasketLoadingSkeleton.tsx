import { View } from "react-native";

import Skeleton from "@/src/components/ui/skeleton/Skeleton";

const BasketLoadingSkeleton = ({
  showSummary = false,
}: {
  showSummary?: boolean;
}) => {
  return (
    <View className="flex-1">
      <View className="gap-4 px-4 pt-5">
        <View className="overflow-hidden rounded-lg border border-border">
          <View className="flex-row items-center gap-3 border-b border-border bg-surface px-3 py-2">
            <Skeleton width={36} height={36} borderRadius={8} />
            <View className="gap-1">
              <Skeleton width={104} height={16} borderRadius={8} />
              <Skeleton width={140} height={12} borderRadius={8} />
            </View>
          </View>

          <View className="gap-3 p-3">
            <View className="flex-row gap-3">
              <Skeleton width={70} height={70} borderRadius={8} />
              <View className="gap-2">
                <Skeleton width={128} height={24} borderRadius={8} />
                <Skeleton width={96} height={12} borderRadius={8} />
                <Skeleton width={76} height={12} borderRadius={8} />
              </View>
            </View>
            <View className="flex-row items-center justify-between border-t border-surface pt-2">
              <Skeleton width={64} height={16} borderRadius={8} />
              <Skeleton width={116} height={44} borderRadius={8} />
            </View>
          </View>
        </View>

        {showSummary ? (
          <>
            <View className="gap-2">
              <Skeleton width={96} height={20} borderRadius={8} />
              <Skeleton width="100%" height={48} borderRadius={8} />
            </View>
            <View className="gap-2">
              <Skeleton width={122} height={20} borderRadius={8} />
              <Skeleton width="100%" height={78} borderRadius={8} />
            </View>
          </>
        ) : null}
      </View>

      {showSummary ? (
        <View className="mt-auto border-t border-border px-4 py-5">
          <Skeleton width="100%" height={56} borderRadius={8} />
        </View>
      ) : null}
    </View>
  );
};

export default BasketLoadingSkeleton;
