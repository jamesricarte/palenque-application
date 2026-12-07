import { useCallback } from "react";
import { useNavigation } from "expo-router";

export function useResetAuthStack() {
  const navigation = useNavigation();

  return useCallback(
    (
      route: "(auth)/complete-profile" | "(auth)/verify-number",
      params?: { social: "login" },
    ) => {
      const state = navigation.getState();
      if (!state) return false;

      navigation.dispatch({
        type: "RESET",
        target: state.key,
        payload: {
          key: state.key,
          routeKeySeq: state.routeKeySeq,
          routeNames: state.routeNames,
          type: state.type,
          stale: false,
          index: 0,
          routes: [params ? { name: route, params } : { name: route }],
        },
      });

      return true;
    },
    [navigation],
  );
}
