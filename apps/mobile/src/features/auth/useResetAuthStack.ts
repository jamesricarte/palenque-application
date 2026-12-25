import { useCallback } from "react";
import { useNavigation } from "expo-router";

export function useResetAuthStack() {
  const navigation = useNavigation();

  return useCallback(
    (roleEnrollment?: "consumer") => {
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
          routes: [
            {
              name: "(auth)/complete-profile",
              ...(roleEnrollment && { params: { roleEnrollment } }),
            },
          ],
        },
      });

      return true;
    },
    [navigation],
  );
}
