import { type ReactNode, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Animated, Easing, type LayoutChangeEvent } from "react-native";
import type { FilterKey } from "./filterTypes";
import { useFilterSwipe } from "./useFilterSwipe";
import { useReducedMotion } from "./useReducedMotion";

type FilterPanel<Key> = {
  key: Key;
  content: ReactNode;
};

type Direction = -1 | 1;

type Motion<Key> = {
  panel: FilterPanel<Key> | null;
  direction: Direction;
  offset: Animated.Value;
  phase: "drag" | "return" | "await-selection" | "select";
  duration?: number;
};

type Stage<Key> = {
  key: Key;
  motion: Motion<Key> | null;
};

type Drag<Key> = {
  origin: Key;
  offset: Animated.Value;
  motion: Motion<Key> | null;
};

export type FilterTransitionOptions<Key extends FilterKey> = {
  selectedKey: Key;
  selectedIndex: number;
  filterKeys: readonly Key[];
  onSelectFilter: (key: Key) => void;
  preview?: ReactNode;
};

const switchDuration = 300;
const returnDuration = 180;
const minimumRemainingDuration = 110;
const distanceThreshold = 0.25;
const velocityThreshold = 0.45;
const flickDistance = 20;
const edgeResistance = 0.25;
const edgeLimit = 0.12;
const previewCacheLimit = 3;
const switchEasing = Easing.bezier(0.32, 0, 0.25, 1);
const settlingEasing = Easing.out(Easing.cubic);

export function useFilterTransition<Key extends FilterKey>(
  options: FilterTransitionOptions<Key>,
  children: ReactNode,
) {
  const { selectedKey, selectedIndex, filterKeys, onSelectFilter, preview } = options;
  const committed = useRef({ key: selectedKey, index: selectedIndex, content: children });
  const snapshots = useRef(new Map<Key, ReactNode>());
  const drag = useRef<Drag<Key> | null>(null);
  const reducedMotion = useReducedMotion();

  const [width, setWidth] = useState(0);
  const [stage, setStage] = useState<Stage<Key>>({ key: selectedKey, motion: null });

  if (stage.key !== selectedKey) {
    const previous = committed.current;
    const pending = stage.motion?.phase === "await-selection" &&
      stage.motion.panel?.key === selectedKey ? stage.motion : null;
    const animate = width > 0 && !reducedMotion && previous.key !== selectedKey;

    setStage({
      key: selectedKey,
      motion: animate ? {
        phase: "select",
        panel: previous,
        direction: pending?.direction ?? (selectedIndex >= previous.index ? 1 : -1),
        offset: pending?.offset ?? new Animated.Value(0),
        duration: pending?.duration,
      } : null,
    });
  }

  useLayoutEffect(() => {
    committed.current = { key: selectedKey, index: selectedIndex, content: children };

    const cache = snapshots.current;
    cache.delete(selectedKey);
    cache.set(selectedKey, children);

    if (cache.size > previewCacheLimit) {
      const oldest = cache.keys().next();
      if (!oldest.done) cache.delete(oldest.value);
    }

    if (drag.current && drag.current.origin !== selectedKey) drag.current = null;
  }, [children, selectedIndex, selectedKey]);

  const motion = stage.motion;

  useLayoutEffect(() => {
    if (!motion) return;

    const finish = () => {
      setStage((current) => current.motion === motion ? { ...current, motion: null } : current);
    };

    if (reducedMotion) {
      finish();
      return;
    }

    if (motion.phase !== "select" && motion.phase !== "return") return;

    const completesSwitch = motion.phase === "select";
    const animation = Animated.timing(motion.offset, {
      toValue: completesSwitch ? -motion.direction * width : 0,
      duration: completesSwitch ? motion.duration ?? switchDuration : returnDuration,
      easing: completesSwitch && motion.duration === undefined ? switchEasing : settlingEasing,
      // Keep settling on the gesture's JS driver so reused panels follow later drags.
      useNativeDriver: false,
      isInteraction: false,
    });

    animation.start(({ finished }) => {
      if (finished) finish();
    });

    return () => animation.stop();
  }, [motion, reducedMotion, width]);

  const directionAt = (distance: number): Direction => distance < 0 ? 1 : -1;

  const adjacent = (direction: Direction) =>
    selectedIndex >= 0 ? filterKeys[selectedIndex + direction] : undefined;

  const move = (distance: number) => {
    const currentDrag = drag.current;

    if (!currentDrag || currentDrag.origin !== selectedKey) return;

    const direction = directionAt(distance);
    const target = adjacent(direction);

    if (reducedMotion) {
      currentDrag.offset.setValue(0);

      if (currentDrag.motion) {
        currentDrag.motion = null;
        setStage({ key: selectedKey, motion: null });
      }

      return;
    }

    const travel = Math.abs(distance);
    const displacement = target === undefined
      ? Math.min(width * edgeLimit, travel * edgeResistance)
      : Math.min(width, travel);

    currentDrag.offset.setValue(direction * -displacement);

    if (
      !currentDrag.motion || currentDrag.motion.direction !== direction ||
      currentDrag.motion.panel?.key !== target
    ) {
      currentDrag.motion = {
        direction,
        phase: "drag",
        offset: currentDrag.offset,
        panel: target === undefined ? null : {
          key: target,
          content: snapshots.current.get(target) ?? preview,
        },
      };
      setStage({ key: selectedKey, motion: currentDrag.motion });
    }
  };

  const restore = () => {
    const currentDrag = drag.current;

    drag.current = null;

    if (currentDrag?.origin === selectedKey && currentDrag.motion) {
      setStage({
        key: selectedKey,
        motion: { ...currentDrag.motion, phase: "return" },
      });
    }
  };

  const swipe = useFilterSwipe({
    canStart: () => width > 0 && !motion && selectedIndex >= 0 && filterKeys.length > 1,
    onStart: (distance) => {
      drag.current = { origin: selectedKey, offset: new Animated.Value(0), motion: null };
      move(distance);
    },
    onMove: move,
    onCancel: restore,
    onRelease: (distance, velocity) => {
      const currentDrag = drag.current;

      if (!currentDrag || currentDrag.origin !== selectedKey) return;

      const direction = directionAt(distance);
      const target = adjacent(direction);
      const travel = Math.abs(distance);
      const flick = travel >= flickDistance && velocity * -direction >= velocityThreshold;

      if (target === undefined || (travel < width * distanceThreshold && !flick)) {
        restore();
        return;
      }

      move(distance);

      const accepted = currentDrag.motion;
      drag.current = null;

      if (accepted) {
        setStage({
          key: selectedKey,
          motion: {
            ...accepted,
            phase: "await-selection",
            duration: Math.max(minimumRemainingDuration, switchDuration * (1 - travel / width)),
          },
        });
      }

      onSelectFilter(target);
    },
  });

  const offset = motion?.offset;
  const direction = motion?.direction;
  const shifted = useMemo(
    () => offset && direction !== undefined ? Animated.add(offset, direction * width) : undefined,
    [direction, offset, width],
  );
  const selectsNewFilter = motion?.phase === "select";

  const onLayout = (event: LayoutChangeEvent) => {
    setWidth(event.nativeEvent.layout.width);
  };

  return {
    panel: reducedMotion ? null : motion?.panel,
    currentOffset: reducedMotion ? undefined : selectsNewFilter ? shifted : offset,
    panelOffset: selectsNewFilter ? offset : shifted,
    onLayout,
    swipe,
  };
}
