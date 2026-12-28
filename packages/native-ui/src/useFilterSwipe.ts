import { useLayoutEffect, useRef, useState } from "react";
import { PanResponder } from "react-native";

type FilterSwipeOptions = {
  canStart: (distance: number) => boolean;
  onStart: (distance: number) => void;
  onMove: (distance: number) => void;
  onRelease: (distance: number, velocity: number) => void;
  onCancel: () => void;
};

const touchSlop = 12;
const horizontalRatio = 1.25;

export function useFilterSwipe(options: FilterSwipeOptions) {
  const callbacks = useRef(options);
  const excluded = useRef(false);
  const verticalIntent = useRef(false);
  const granted = useRef(false);
  const claimedDistance = useRef(0);

  useLayoutEffect(() => {
    callbacks.current = options;
  });

  const [excludeSwipe] = useState(() => (value: boolean) => {
    excluded.current = value;
  });

  const [responder] = useState(() => {
    const cancel = () => {
      if (!granted.current) return;

      granted.current = false;
      callbacks.current.onCancel();
    };

    return PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onStartShouldSetPanResponderCapture: (_event, gesture) => {
        if (gesture.numberActiveTouches === 1) {
          excluded.current = false;
          verticalIntent.current = false;
        }

        return false;
      },
      onMoveShouldSetPanResponder: (_event, gesture) => {
        if (excluded.current || verticalIntent.current || gesture.numberActiveTouches > 1) {
          return false;
        }

        const horizontal = Math.abs(gesture.dx);
        const vertical = Math.abs(gesture.dy);

        if (Math.max(horizontal, vertical) < touchSlop) return false;

        if (horizontal <= vertical * horizontalRatio) {
          verticalIntent.current = true;
          return false;
        }

        if (!callbacks.current.canStart(gesture.dx)) return false;

        claimedDistance.current = gesture.dx;
        return true;
      },
      onPanResponderGrant: () => {
        granted.current = true;
        callbacks.current.onStart(claimedDistance.current);
      },
      onPanResponderStart: (_event, gesture) => {
        if (gesture.numberActiveTouches > 1) cancel();
      },
      onPanResponderMove: (_event, gesture) => {
        if (gesture.numberActiveTouches > 1) {
          cancel();
          return;
        }

        if (granted.current) {
          callbacks.current.onMove(claimedDistance.current + gesture.dx);
        }
      },
      onPanResponderRelease: (_event, gesture) => {
        if (!granted.current) return;

        granted.current = false;
        callbacks.current.onRelease(claimedDistance.current + gesture.dx, gesture.vx);
      },
      onPanResponderTerminate: cancel,
    });
  });

  return { panHandlers: responder.panHandlers, excludeSwipe };
}
