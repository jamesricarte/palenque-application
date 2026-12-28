import { type PropsWithChildren } from "react";
import { Animated, StyleSheet, View } from "react-native";
import type { FilterKey } from "./filterTypes";
import { useFilterTransition } from "./useFilterTransition";

type FilterTransitionProps = PropsWithChildren<{
  selectedIndex: number;
  selectedKey: FilterKey;
}>;

export function FilterTransition({
  selectedIndex,
  selectedKey,
  children,
}: FilterTransitionProps) {
  const motion = useFilterTransition(selectedKey, selectedIndex, children);

  return (
    <View style={styles.viewport} onLayout={motion.onLayout}>
      {motion.outgoing && motion.offsets ? (
        <Animated.View
          key={JSON.stringify(motion.outgoing.key)}
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[
            styles.outgoing,
            { transform: [{ translateX: motion.offsets.outgoing }] },
          ]}
        >
          {motion.outgoing.content}
        </Animated.View>
      ) : null}

      <Animated.View
        key={JSON.stringify(selectedKey)}
        style={[
          styles.panel,
          motion.offsets
            ? { transform: [{ translateX: motion.offsets.incoming }] }
            : undefined,
        ]}
      >
        {children}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  viewport: { flex: 1, overflow: "hidden" },
  panel: { flex: 1 },
  outgoing: StyleSheet.absoluteFill,
});
