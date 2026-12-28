import { useContext } from "react";
import { FlatList, type FlatListProps } from "react-native";
import { FilterPanelActiveContext } from "./filterPanelContext";

export function FilterPanelList<Item>(props: FlatListProps<Item>) {
  const active = useContext(FilterPanelActiveContext);

  return <FlatList {...props} onEndReached={active ? props.onEndReached : undefined} />;
}
