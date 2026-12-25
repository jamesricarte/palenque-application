import React, {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AccessibilityInfo, Platform } from "react-native";
import { useSegments } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Snackbar } from "@/src/components/ui/Snackbar";

type SnackbarContextType = {
  showSnackbar: (message: string) => void;
  showSnackbarOnConsumerEntry: (message: string) => void;
};

export const SnackbarContext = createContext<SnackbarContextType | null>(null);

export function SnackbarProvider({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const segments = useSegments();
  const [notification, setNotification] = useState<{
    message: string;
    id: number;
  } | null>(null);
  const [visible, setVisible] = useState(false);
  const [shownId, setShownId] = useState<number | null>(null);
  const nextId = useRef(0);
  const [pendingMessage, setPendingMessage] = useState<string | null>(null);

  const isConsumerTab = (segments as readonly string[]).includes(
    "(consumer-tabs)",
  );
  const isVendorTab = (segments as readonly string[]).includes("(vendor-tabs)");
  const isConsumerHome =
    isConsumerTab && (segments as readonly string[]).includes("home");

  const showSnackbar = useCallback((message: string) => {
    setNotification({ message, id: ++nextId.current });
    setVisible(true);
  }, []);
  const showSnackbarOnConsumerEntry = useCallback((message: string) => {
    setPendingMessage(message);
  }, []);
  const handleShown = useCallback(() => {
    if (notification) setShownId(notification.id);
  }, [notification]);
  const handleDismissed = useCallback(() => {
    setNotification((current) => (current === notification ? null : current));
  }, [notification]);
  const context = useMemo(
    () => ({ showSnackbar, showSnackbarOnConsumerEntry }),
    [showSnackbar, showSnackbarOnConsumerEntry],
  );

  useEffect(() => {
    if (!isConsumerHome || !pendingMessage) return;

    showSnackbar(pendingMessage);
    setPendingMessage(null);
  }, [isConsumerHome, pendingMessage, showSnackbar]);

  useEffect(() => {
    if (!notification) return;

    if (Platform.OS === "ios") {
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
            isConsumerTab || isVendorTab
              ? 80 + Math.max(insets.bottom, 14)
              : insets.bottom + 16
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
