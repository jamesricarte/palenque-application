import { useCallback } from "react";
import { AppState } from "react-native";
import { useFocusEffect } from "expo-router";

export const useRefreshOnFocus = (
  refresh: (isCurrent: () => boolean) => Promise<void>,
) => {
  useFocusEffect(
    useCallback(() => {
      let request = 0;
      let previousState = AppState.currentState;

      const run = () => {
        const activeRequest = ++request;

        void refresh(() => activeRequest === request);
      };

      run();

      const subscription = AppState.addEventListener("change", (nextState) => {
        if (nextState === "active" && previousState !== "active") run();

        previousState = nextState;
      });

      return () => {
        request++;
        subscription.remove();
      };
    }, [refresh]),
  );
};
