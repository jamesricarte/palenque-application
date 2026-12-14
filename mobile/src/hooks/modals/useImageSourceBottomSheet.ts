import { useCallback, useEffect, useRef } from "react";
import { Platform } from "react-native";

import type { ImageSource } from "@/src/types/imagePicker";

type ImageSourceBottomSheetOptions = {
  visible: boolean;
  onClose: () => void;
  onSelect: (source: ImageSource) => void | Promise<void>;
};

export const useImageSourceBottomSheet = (
  options: ImageSourceBottomSheetOptions,
) => {
  const pendingSource = useRef<ImageSource | null>(null);
  const selectionRequested = useRef(false);
  const callbacks = useRef(options);

  callbacks.current = options;

  useEffect(() => {
    if (options.visible) {
      pendingSource.current = null;
      selectionRequested.current = false;
    }
  }, [options.visible]);

  useEffect(
    () => () => {
      pendingSource.current = null;
    },
    [],
  );

  const handleClose = useCallback(() => {
    pendingSource.current = null;
    callbacks.current.onClose();
  }, []);

  const handleSelect = useCallback((source: ImageSource) => {
    if (!callbacks.current.visible || selectionRequested.current) return;

    selectionRequested.current = true;
    pendingSource.current = Platform.OS === "web" ? null : source;
    callbacks.current.onClose();

    if (Platform.OS === "web") void callbacks.current.onSelect(source);
  }, []);

  const handleDismiss = useCallback(() => {
    const source = pendingSource.current;

    pendingSource.current = null;

    if (source) void callbacks.current.onSelect(source);
  }, []);

  return {
    handleClose,
    handleSelect,
    handleDismiss,
  };
};
