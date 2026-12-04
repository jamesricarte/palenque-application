type AccountMode = "consumer" | "vendor";
type ModeState = {
  key: string;
  routeKeySeq: number;
  index: number;
  routeNames: string[];
  type?: string;
  stale: false;
  routes: { key?: string; name: string }[];
};

export type AccountModeNavigation = {
  getState: () => ModeState | undefined;
  reset: (state: ModeState) => void;
};

export const switchAccountMode = (
  navigation: AccountModeNavigation,
  mode: AccountMode,
) => {
  const state = navigation.getState();
  const routeName = mode === "vendor" ? "(vendor-tabs)" : "(consumer-tabs)";

  if (!state || !state.routeNames.includes(routeName)) return false;

  // SDK 58 requires a complete reset state and mints a new route key when omitted.
  navigation.reset({
    key: state.key,
    routeKeySeq: state.routeKeySeq,
    routeNames: state.routeNames,
    type: state.type,
    stale: false,
    index: 0,
    routes: [{ name: routeName }],
  });

  return true;
};
