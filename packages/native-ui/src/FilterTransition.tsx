import { type PropsWithChildren } from "react";
import { Animated, StyleSheet, View } from "react-native";
import {
  FilterPanelActiveContext,
  FilterSwipeExclusionContext,
} from "./filterPanelContext";
import type { FilterKey } from "./filterTypes";
import {
  type FilterTransitionOptions,
  useFilterTransition,
} from "./useFilterTransition";

export function FilterTransition<Key extends FilterKey>({
  children,
  ...options
}: PropsWithChildren<FilterTransitionOptions<Key>>) {
  const motion = useFilterTransition(options, children);

  return (
    <FilterSwipeExclusionContext.Provider value={motion.swipe.excludeSwipe}>
      <View style={styles.viewport} onLayout={motion.onLayout} {...motion.swipe.panHandlers}>
        {motion.panel && motion.panelOffset ? (
          <Animated.View
            key={JSON.stringify(motion.panel.key)}
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={[
              styles.outgoing,
              { transform: [{ translateX: motion.panelOffset }] },
            ]}
          >
            <FilterPanelActiveContext.Provider value={false}>
              {motion.panel.content}
            </FilterPanelActiveContext.Provider>
          </Animated.View>
        ) : null}

        <Animated.View
          key={JSON.stringify(options.selectedKey)}
          style={[
            styles.panel,
            motion.currentOffset
              ? { transform: [{ translateX: motion.currentOffset }] }
              : undefined,
          ]}
        >
          <FilterPanelActiveContext.Provider value>
            {children}
          </FilterPanelActiveContext.Provider>
        </Animated.View>
      </View>
    </FilterSwipeExclusionContext.Provider>
  );
}

const styles = StyleSheet.create({
  viewport: { flex: 1, overflow: "hidden" },
  panel: { flex: 1 },
  outgoing: StyleSheet.absoluteFill,
});
