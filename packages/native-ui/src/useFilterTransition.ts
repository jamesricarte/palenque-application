import { type ReactNode, useLayoutEffect, useRef, useState } from "react";
import { Animated, Easing, type LayoutChangeEvent, Platform } from "react-native";
import type { FilterKey } from "./filterTypes";
import { useReducedMotion } from "./useReducedMotion";

type FilterPanel = {
  key: FilterKey;
  index: number;
  content: ReactNode;
};

type Transition = {
  key: FilterKey;
  outgoing: FilterPanel | null;
  progress: Animated.Value;
  direction: number;
};

const duration = 300;
const easing = Easing.bezier(0.32, 0, 0.25, 1);

export function useFilterTransition(
  selectedKey: FilterKey,
  selectedIndex: number,
  children: ReactNode,
) {
  const committed = useRef<FilterPanel>({
    key: selectedKey,
    index: selectedIndex,
    content: children,
  });
  const reducedMotion = useReducedMotion();

  const [width, setWidth] = useState(0);
  const [transition, setTransition] = useState<Transition>(() => ({
    key: selectedKey,
    outgoing: null,
    progress: new Animated.Value(1),
    direction: 1,
  }));

  if (transition.key !== selectedKey) {
    const previous = committed.current;
    const animate = width > 0 && !reducedMotion && previous.key !== selectedKey;

    setTransition({
      key: selectedKey,
      outgoing: animate ? previous : null,
      progress: new Animated.Value(animate ? 0 : 1),
      direction: selectedIndex >= previous.index ? 1 : -1,
    });
  }

  useLayoutEffect(() => {
    committed.current = {
      key: selectedKey,
      index: selectedIndex,
      content: children,
    };
  }, [children, selectedIndex, selectedKey]);

  useLayoutEffect(() => {
    if (!transition.outgoing) return;

    const finish = () => {
      setTransition((current) =>
        current === transition ? { ...current, outgoing: null } : current,
      );
    };

    if (reducedMotion) {
      finish();
      return;
    }

    const animation = Animated.timing(transition.progress, {
      toValue: 1,
      duration,
      easing,
      useNativeDriver: Platform.OS !== "web",
      isInteraction: false,
    });

    animation.start(({ finished }) => {
      if (finished) finish();
    });

    return () => animation.stop();
  }, [reducedMotion, transition]);

  const distance = transition.direction * width;
  const outgoing = reducedMotion ? null : transition.outgoing;
  const offsets = outgoing
    ? {
        incoming: transition.progress.interpolate({
          inputRange: [0, 1],
          outputRange: [distance, 0],
        }),
        outgoing: transition.progress.interpolate({
          inputRange: [0, 1],
          outputRange: [0, -distance],
        }),
      }
    : null;

  const onLayout = (event: LayoutChangeEvent) => {
    setWidth(event.nativeEvent.layout.width);
  };

  return { outgoing, offsets, onLayout };
}
