import { StatusBar } from "expo-status-bar";
import { ArrowLeft, CloudOff, Store } from "lucide-react-native";
import { FlatList, Pressable, RefreshControl, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { themeColors } from "@/src/constants/theme";
import PublicMarketListCard from "@/src/features/app/public-markets/components/PublicMarketListCard";
import PublicMarketsLoadingSkeleton from "@/src/features/app/public-markets/components/PublicMarketsLoadingSkeleton";
import { usePublicMarkets } from "@/src/features/app/public-markets/usePublicMarkets";

const PublicMarketsScreen = () => {
  const markets = usePublicMarkets();

  return (
    <SafeAreaView className="flex-1 bg-surface">
      <StatusBar style="dark" />
      <View className="flex-row items-center gap-3 border-b border-white-600 bg-white px-4 py-3">
        <Pressable
          onPress={markets.handleBack}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          className="h-11 w-8 items-center justify-center"
        >
          <ArrowLeft size={24} color={themeColors.text} />
        </Pressable>
        <Text className="flex-1 text-xl font-semibold text-brandBlack-500">
          Nearby Public Markets
        </Text>
      </View>
      <FlatList
        data={markets.loading || markets.error ? [] : markets.markets}
        keyExtractor={(market) => market.id}
        contentContainerClassName="flex-grow px-4 pt-4 pb-6"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={markets.refreshing}
            onRefresh={markets.handleRefresh}
            enabled={!markets.loading}
            colors={[themeColors.primary]}
            tintColor={themeColors.primary}
          />
        }
        renderItem={({ item: market }) => (
          <PublicMarketListCard
            market={market}
            onPress={markets.handleOpenMarket}
          />
        )}
        ListEmptyComponent={
          markets.loading ? (
            <PublicMarketsLoadingSkeleton />
          ) : (
            <View className="items-center px-4 py-16">
              {markets.error ? (
                <CloudOff size={40} color={themeColors.muted} />
              ) : (
                <Store size={40} color={themeColors.muted} />
              )}
              <Text className="mt-4 text-center text-lg font-semibold text-brandBlack-500">
                {markets.error
                  ? "Unable to load public markets"
                  : "No public markets yet"}
              </Text>
              <Text className="mt-2 text-center font-sans text-sm text-white-700">
                {markets.error
                  ? "Check your connection and try again."
                  : "Markets will appear here when they become available."}
              </Text>
              {markets.error && (
                <Pressable
                  onPress={markets.handleRetry}
                  accessibilityRole="button"
                  className="mt-5 rounded-lg bg-primary-500 px-6 py-3"
                >
                  <Text className="font-medium text-white">Try again</Text>
                </Pressable>
              )}
            </View>
          )
        }
        ListFooterComponent={
          markets.hasMore ? (
            <Pressable
              onPress={markets.handleLoadMore}
              accessibilityRole="button"
              className="items-center rounded-lg border border-primary-500 bg-white py-3"
            >
              <Text className="font-medium text-primary-500">
                Show more markets
              </Text>
            </Pressable>
          ) : undefined
        }
      />
    </SafeAreaView>
  );
};

export default PublicMarketsScreen;
