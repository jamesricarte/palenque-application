import { useEffect, useRef, useState } from "react";

const countdownSeconds = 10;
const second = 1000;

export function useDeliveryOfferCountdown(
  visible: boolean,
  processing: boolean,
  minimize: () => void,
  paused = false,
) {
  const clock = useRef<{ deadline: number | null; pausedRemaining: number | null }>({
    deadline: null,
    pausedRemaining: null,
  });

  const [seconds, setSeconds] = useState(countdownSeconds);

  useEffect(() => {
    if (processing) {
      clock.current.deadline = null;
      clock.current.pausedRemaining = null;
      return;
    }

    if (paused) {
      if (clock.current.deadline !== null) {
        clock.current.pausedRemaining = Math.max(0, clock.current.deadline - Date.now());
        clock.current.deadline = null;
      }
      return;
    }

    if (!visible) return;

    const expiresAt =
      clock.current.deadline ??
      Date.now() + (clock.current.pausedRemaining ?? countdownSeconds * second);
    let timer: ReturnType<typeof setTimeout> | undefined;

    clock.current.deadline = expiresAt;
    clock.current.pausedRemaining = null;

    const update = () => {
      const remaining = Math.max(0, expiresAt - Date.now());

      setSeconds(Math.ceil(remaining / second));

      if (remaining === 0) {
        minimize();
      } else {
        timer = setTimeout(update, remaining % second || second);
      }
    };

    update();

    return () => clearTimeout(timer);
  }, [minimize, paused, processing, visible]);

  const expired =
    clock.current.deadline !== null && Date.now() >= clock.current.deadline;

  return expired && !processing && !paused ? 0 : seconds;
}
