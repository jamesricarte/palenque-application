import { createContext } from "react";

export const FilterPanelActiveContext = createContext(true);
export const FilterSwipeExclusionContext = createContext<(excluded: boolean) => void>(
  () => undefined,
);
