import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from "react";
import { AccessibilityInfo, Platform } from "react-native";
import { useSegments } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Snackbar } from "@/src/components/ui/Snackbar";
import useAuth from "@/src/hooks/useAuth";

type SnackbarDestination =
  { route: "login" } | { route: "dashboard"; userId: string };

type SnackbarContextType = {
  showSnackbarOnEntry: (
    message: string,
    destination: SnackbarDestination,
  ) => void;
};

type EntryNotification = {
  message: string;
  destination: SnackbarDestination;
};

export const SnackbarContext = createContext<SnackbarContextType | null>(null);

export function SnackbarProvider({ children }: PropsWithChildren) {
  const auth = useAuth();
  const insets = useSafeAreaInsets();
  const segments: readonly string[] = useSegments();
  const nextId = useRef(0);

  const [pending, setPending] = useState<EntryNotification | null>(null);
  const [notification, setNotification] = useState<{
    message: string;
    id: number;
  } | null>(null);
  const [visible, setVisible] = useState(false);
  const [shownId, setShownId] = useState<number | null>(null);

  const accountId = auth.session?.user.id;
  const isRiderTab = segments.includes("(tabs)");
  const route = segments.at(-1);

  const showSnackbarOnEntry = useCallback(
    (message: string, destination: SnackbarDestination) => {
      setPending({ message, destination });
    },
    [],
  );

  const handleShown = useCallback(() => {
    if (notification) setShownId(notification.id);
  }, [notification]);

  const handleDismissed = useCallback(() => {
    setNotification((current) => (current === notification ? null : current));
  }, [notification]);

  const context = useMemo(
    () => ({ showSnackbarOnEntry }),
    [showSnackbarOnEntry],
  );

  useEffect(() => {
    if (!pending || auth.loading) return;

    const { destination, message } = pending;

    if (destination.route === "dashboard" && destination.userId !== accountId) {
      setPending(null);
      return;
    }

    if (route !== destination.route) return;
    if (destination.route === "login" ? accountId : !auth.enrolled) return;

    setPending(null);
    setNotification({ message, id: ++nextId.current });
    setVisible(true);
  }, [accountId, auth.enrolled, auth.loading, pending, route]);

  useEffect(() => {
    if (notification && Platform.OS === "ios") {
      AccessibilityInfo.announceForAccessibility(notification.message);
    }
  }, [notification]);

  useEffect(() => {
    if (!notification || !visible || shownId !== notification.id) return;

    const timer = setTimeout(() => setVisible(false), 3000);
    return () => clearTimeout(timer);
  }, [notification, visible, shownId]);

  return (
    <SnackbarContext.Provider value={context}>
      {children}
      {notification ? (
        <Snackbar
          message={notification.message}
          bottom={
            isRiderTab ? 80 + Math.max(insets.bottom, 14) : insets.bottom + 16
          }
          visible={visible}
          notificationId={notification.id}
          onShown={handleShown}
          onDismissed={handleDismissed}
        />
      ) : null}
    </SnackbarContext.Provider>
  );
}
