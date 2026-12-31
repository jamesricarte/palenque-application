import { Redirect } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Bell } from "lucide-react-native";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { themeColors } from "@/src/constants/theme";
import { NotificationRow } from "@/src/features/app/notifications/components/NotificationRow";
import NotificationsLoadingSkeleton from "@/src/features/app/notifications/components/NotificationsLoadingSkeleton";
import type { InboxAudience } from "@/src/features/app/notifications/notificationQueries";
import { useNotifications } from "@/src/features/app/notifications/useNotifications";

export function NotificationInbox({ audience }: { audience: InboxAudience }) {
  const inbox = useNotifications(audience);

  if (inbox.requiresSignIn) return <Redirect href="/(auth)/login" />;

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-surface">
      <StatusBar style="dark" />
      <View className="border-b border-border bg-white px-4 pb-5 pt-2">
        <Text className="text-xl font-bold text-ink">Notifications</Text>
      </View>
      <View className="flex-row gap-2 border-b border-border bg-white px-4 py-4">
        {inbox.filters.map((filter) => (
          <Pressable
            key={filter}
            accessibilityRole="tab"
            accessibilityState={{ selected: inbox.filter === filter }}
            onPress={() => inbox.setFilter(filter)}
            className={`rounded-lg border px-4 py-2 ${
              inbox.filter === filter
                ? "border-primary-500 bg-primary-500"
                : "border-border bg-white"
            }`}
          >
            <Text
              className={`font-medium text-sm ${inbox.filter === filter ? "text-white" : "text-ink"}`}
            >
              {filter}
            </Text>
          </Pressable>
        ))}
      </View>

      {inbox.loading ? (
        <NotificationsLoadingSkeleton />
      ) : (
        <FlatList
          key={inbox.filter}
          data={inbox.notifications}
          keyExtractor={(notification) => String(notification.id)}
          renderItem={({ item }) => (
            <NotificationRow
              notification={item}
              onPress={inbox.openNotification}
            />
          )}
          contentContainerStyle={{ paddingBottom: 24 }}
          refreshControl={
            <RefreshControl
              refreshing={inbox.refreshing}
              onRefresh={inbox.refresh}
              tintColor={themeColors.primary}
              colors={[themeColors.primary]}
            />
          }
          ListHeaderComponent={
            inbox.loadError ? (
              <View className="items-center gap-2 px-4 py-6">
                <Text
                  accessibilityRole="alert"
                  className="text-center font-sans text-sm text-muted"
                >
                  Couldn’t load notifications.
                </Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={inbox.refresh}
                  className="min-h-11 justify-center px-4"
                >
                  <Text className="font-semibold text-sm text-primary-600">
                    Try again
                  </Text>
                </Pressable>
              </View>
            ) : undefined
          }
          ListEmptyComponent={
            inbox.hasData && !inbox.loadError ? (
              <View className="items-center gap-3 px-8 py-14">
                <View className="h-12 w-12 items-center justify-center rounded-full bg-primary-50">
                  <Bell size={24} color={themeColors.primary} />
                </View>
                <Text className="text-center font-medium text-base text-ink">
                  {inbox.filter === "Unread"
                    ? "No unread notifications"
                    : "No notifications yet"}
                </Text>
              </View>
            ) : undefined
          }
          ListFooterComponent={
            inbox.hasMore ? (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{
                  disabled: inbox.loadingMore,
                  busy: inbox.loadingMore,
                }}
                disabled={inbox.loadingMore}
                onPress={inbox.loadMore}
                className="min-h-14 flex-row items-center justify-center gap-2 px-4"
              >
                {inbox.loadingMore ? (
                  <ActivityIndicator color={themeColors.primary} />
                ) : null}
                <Text className="font-semibold text-sm text-primary-600">
                  {inbox.pageError
                    ? "Retry loading more"
                    : "Show more notifications"}
                </Text>
              </Pressable>
            ) : undefined
          }
        />
      )}
    </SafeAreaView>
  );
}
