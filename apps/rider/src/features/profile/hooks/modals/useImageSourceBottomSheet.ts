import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Keyboard,
  PanResponder,
  Platform,
  type LayoutChangeEvent,
} from "react-native";

import type { ImageSource } from "@/src/features/profile/types/profileImage";

type ImageSourceBottomSheetOptions = {
  visible: boolean;
  onClose: () => void;
  onSelect: (source: ImageSource) => void | Promise<void>;
};

export const useImageSourceBottomSheet = (
  options: ImageSourceBottomSheetOptions,
) => {
  const [mounted, setMounted] = useState(options.visible);
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(800)).current;
  const panelHeight = useRef(800);
  const lastMovement = useRef(0);
  const lastDistance = useRef(0);
  const callbacks = useRef(options);
  const closeRequested = useRef(false);
  const pendingSource = useRef<ImageSource | null>(null);

  callbacks.current = options;

  const handleDismiss = useCallback(() => {
    if (callbacks.current.visible) return;

    const source = pendingSource.current;

    pendingSource.current = null;
    if (source) void callbacks.current.onSelect(source);
  }, []);

  useEffect(() => {
    if (!mounted && Platform.OS !== "ios") handleDismiss();
  }, [mounted, handleDismiss]);

  useEffect(() => {
    let active = true;

    if (options.visible) {
      closeRequested.current = false;
      pendingSource.current = null;
      Keyboard.dismiss();
      setMounted(true);
    }

    const animation = Animated.parallel([
      Animated.timing(opacity, {
        toValue: options.visible ? 1 : 0,
        duration: 220,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: options.visible ? 0 : panelHeight.current,
        duration: 220,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]);

    animation.start(({ finished }) => {
      if (active && finished && !options.visible) setMounted(false);
    });

    return () => {
      active = false;
      animation.stop();
    };
  }, [options.visible, opacity, translateY]);

  const handleClose = useCallback((source?: ImageSource) => {
    if (!callbacks.current.visible || closeRequested.current) return;

    closeRequested.current = true;
    pendingSource.current = Platform.OS === "web" ? null : (source ?? null);
    callbacks.current.onClose();

    if (source && Platform.OS === "web") {
      void callbacks.current.onSelect(source);
    }
  }, []);

  const restorePosition = useCallback(() => {
    Animated.timing(translateY, {
      toValue: 0,
      duration: 180,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [translateY]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_event, gesture) =>
          gesture.dy > 6 && Math.abs(gesture.dy) > Math.abs(gesture.dx),
        onPanResponderGrant: () => {
          translateY.stopAnimation();
          lastDistance.current = 0;
          lastMovement.current = Date.now();
        },
        onPanResponderMove: (_event, gesture) => {
          const distance = Math.max(0, gesture.dy);

          if (Math.abs(distance - lastDistance.current) > 0.5) {
            lastMovement.current = Date.now();
            lastDistance.current = distance;
          }

          translateY.setValue(distance);
        },
        onPanResponderRelease: (_event, gesture) => {
          const movingDown =
            gesture.dy > 6 && Date.now() - lastMovement.current < 150;

          if (movingDown || gesture.dy > panelHeight.current / 2) handleClose();
          else restorePosition();
        },
        onPanResponderTerminate: restorePosition,
      }),
    [handleClose, restorePosition, translateY],
  );

  const handleLayout = (event: LayoutChangeEvent) => {
    panelHeight.current = event.nativeEvent.layout.height;
  };

  return {
    mounted,
    opacity,
    translateY,
    panHandlers: panResponder.panHandlers,
    handleClose: () => handleClose(),
    handleSelect: handleClose,
    handleDismiss,
    handleLayout,
  };
};
