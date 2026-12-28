import { useCallback, useLayoutEffect, useRef } from "react";
import type { LayoutChangeEvent, ScrollViewInstance } from "react-native";
import type { FilterKey } from "./filterTypes";
import { useReducedMotion } from "./useReducedMotion";

type FilterLayout = {
  x: number;
  width: number;
};

const recenterDelay = 420;

export function useFilterStrip(selected: FilterKey) {
  const scrollRef = useRef<ScrollViewInstance>(null);
  const filterLayouts = useRef(new Map<FilterKey, FilterLayout>());
  const viewportWidth = useRef(0);
  const contentWidth = useRef(0);
  const lastTarget = useRef<{ key: FilterKey; offset: number } | null>(null);
  const lastSelected = useRef(selected);
  const canRecenter = useRef(true);
  const pendingRecenter = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reducedMotion = useReducedMotion();

  const cancelRecenter = useCallback(() => {
    if (pendingRecenter.current === null) return;

    clearTimeout(pendingRecenter.current);
    pendingRecenter.current = null;
  }, []);

  const centerSelected = useCallback(() => {
    const layout = filterLayouts.current.get(selected);
    const scrollView = scrollRef.current;
    const viewport = viewportWidth.current;
    const content = contentWidth.current;
    const previous = lastTarget.current;

    if (
      !canRecenter.current || !layout || !scrollView ||
      viewport <= 0 || content <= 0
    ) {
      return;
    }

    const centered = layout.x + (layout.width - viewport) / 2;
    const offset = Math.max(0, Math.min(centered, content - viewport));

    if (previous?.key === selected && previous.offset === offset) return;

    scrollView.scrollTo({
      x: offset,
      animated: previous !== null && !reducedMotion,
    });
    lastTarget.current = { key: selected, offset };
  }, [reducedMotion, selected]);

  useLayoutEffect(() => {
    const changed = lastSelected.current !== selected;

    lastSelected.current = selected;
    canRecenter.current = !changed || reducedMotion;

    if (canRecenter.current) {
      centerSelected();
      return;
    }

    pendingRecenter.current = setTimeout(() => {
      pendingRecenter.current = null;
      canRecenter.current = true;
      centerSelected();
    }, recenterDelay);

    return cancelRecenter;
  }, [cancelRecenter, centerSelected, reducedMotion, selected]);

  const onViewportLayout = (event: LayoutChangeEvent) => {
    viewportWidth.current = event.nativeEvent.layout.width;
    centerSelected();
  };

  const onContentSizeChange = (width: number) => {
    contentWidth.current = width;
    centerSelected();
  };

  const onFilterLayout = (key: FilterKey, event: LayoutChangeEvent) => {
    const { x, width } = event.nativeEvent.layout;

    filterLayouts.current.set(key, { x, width });

    if (key === selected) centerSelected();
  };

  return {
    scrollRef,
    onViewportLayout,
    onContentSizeChange,
    onFilterLayout,
    onScrollBeginDrag: cancelRecenter,
  };
}
