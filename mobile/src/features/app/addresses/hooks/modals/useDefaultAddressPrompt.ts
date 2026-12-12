import { Keyboard } from "react-native";
import { useEffect, useRef } from "react";

export const useDefaultAddressPrompt = (
  saving: boolean,
  onConfirm: () => Promise<void> | undefined,
  onClose: () => void,
) => {
  const confirming = useRef(false);

  useEffect(() => {
    Keyboard.dismiss();
  }, []);

  return {
    confirm: async () => {
      if (saving || confirming.current) return;

      confirming.current = true;

      try {
        await onConfirm();
      } finally {
        confirming.current = false;
      }
    },
    close: () => {
      if (!saving && !confirming.current) onClose();
    },
  };
};
