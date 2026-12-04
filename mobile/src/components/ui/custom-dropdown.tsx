import { themeColors } from "@/src/constants/theme";
import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  ActivityIndicator,
  Animated,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

type CustomDropdownProps<T> = {
  items: T[];
  selectedItem: T | null;
  isOpen: boolean;
  loading?: boolean;
  placeholder: string;
  emptyText: string;
  onToggle: () => void;
  onSelect: (item: T) => void;
  keyExtractor: (item: T) => string | number;
  labelExtractor: (item: T) => string;
  isItemDisabled?: (item: T) => boolean;
  renderItemSubtext?: (item: T) => React.ReactNode;
};

export const CustomDropdown = <T,>({
  items,
  selectedItem,
  isOpen,
  loading = false,
  placeholder,
  emptyText,
  onToggle,
  onSelect,
  keyExtractor,
  labelExtractor,
  isItemDisabled,
  renderItemSubtext,
}: CustomDropdownProps<T>) => {
  const [shouldRender, setShouldRender] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isOpen) {
      setShouldRender(true);
      fadeAnim.setValue(1);
    } else if (shouldRender) {
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 100,
        useNativeDriver: true,
      }).start(() => {
        setShouldRender(false);
      });
    }
  }, [isOpen, shouldRender, fadeAnim]);

  return (
    <View className="relative">
      <Pressable
        onPress={onToggle}
        className="flex-row items-center justify-between p-4 bg-white border rounded-lg border-border"
      >
        <View className="flex-1 pr-3">
          <Text
            className={`font-sans text-base ${selectedItem ? "text-black" : "text-muted"}`}
          >
            {selectedItem ? labelExtractor(selectedItem) : placeholder}
          </Text>
        </View>

        {loading ? (
          <ActivityIndicator size="small" color={themeColors.primary} />
        ) : (
          <Ionicons
            name={isOpen ? "chevron-up" : "chevron-down"}
            size={20}
            color={themeColors.muted}
          />
        )}
      </Pressable>

      {/* Dropdown */}
      {shouldRender ? (
        <Animated.View
          style={{ opacity: fadeAnim, top: 58 }}
          className="absolute z-20 w-full overflow-hidden bg-white border rounded-lg shadow-lg border-border"
        >
          {loading ? (
            <View className="items-center py-4">
              <ActivityIndicator size="small" color={themeColors.primary} />
            </View>
          ) : items.length > 0 ? (
            <ScrollView
              nestedScrollEnabled
              className="max-h-60"
              showsVerticalScrollIndicator={false}
            >
              {items.map((item, index) => {
                const itemKey = keyExtractor(item);
                const isSelected =
                  selectedItem !== null &&
                  keyExtractor(selectedItem) === itemKey;
                const isDisabled = isItemDisabled?.(item) ?? false;

                return (
                  <Pressable
                    key={itemKey}
                    disabled={isDisabled}
                    onPress={() => onSelect(item)}
                    className={`flex-row items-center justify-between px-4 py-3 ${index !== items.length - 1 ? "border-b border-border" : ""} ${isDisabled ? "opacity-60" : ""} ${isSelected ? "bg-surface" : "bg-white"}`}
                  >
                    <View className="flex-1 pr-3">
                      <Text
                        className={`font-sans text-base ${isDisabled ? "text-muted" : "text-black"}`}
                      >
                        {labelExtractor(item)}
                      </Text>

                      {renderItemSubtext ? renderItemSubtext(item) : null}
                    </View>

                    {isSelected ? (
                      <Ionicons
                        name="checkmark"
                        size={18}
                        color={themeColors.primary}
                      />
                    ) : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          ) : (
            <View className="px-4 py-3">
              <Text className="font-sans text-base text-muted">
                {emptyText}
              </Text>
            </View>
          )}
        </Animated.View>
      ) : null}
    </View>
  );
};
