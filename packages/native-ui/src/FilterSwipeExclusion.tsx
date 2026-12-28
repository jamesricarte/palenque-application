import { type PropsWithChildren, useContext } from "react";
import { View } from "react-native";
import { FilterSwipeExclusionContext } from "./filterPanelContext";

export function FilterSwipeExclusion({ children }: PropsWithChildren) {
  const excludeSwipe = useContext(FilterSwipeExclusionContext);

  return (
    <View
      onTouchStart={() => excludeSwipe(true)}
      onTouchEnd={() => excludeSwipe(false)}
      onTouchCancel={() => excludeSwipe(false)}
    >
      {children}
    </View>
  );
}
