import { type ReactNode } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import type { FilterKey } from "./filterTypes";
import { useFilterStrip } from "./useFilterStrip";

type FilterStripProps<Item> = {
  items: readonly Item[];
  selected: FilterKey;
  getKey: (item: Item) => FilterKey;
  renderItem: (item: Item) => ReactNode;
};

export function FilterStrip<Item>({
  items,
  selected,
  getKey,
  renderItem,
}: FilterStripProps<Item>) {
  const strip = useFilterStrip(selected);

  return (
    <ScrollView
      ref={strip.scrollRef}
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.content}
      onLayout={strip.onViewportLayout}
      onContentSizeChange={strip.onContentSizeChange}
      onScrollBeginDrag={strip.onScrollBeginDrag}
    >
      {items.map((item) => {
        const key = getKey(item);

        return (
          <View
            key={JSON.stringify(key)}
            onLayout={(event) => strip.onFilterLayout(key, event)}
          >
            {renderItem(item)}
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { columnGap: 8 },
});
