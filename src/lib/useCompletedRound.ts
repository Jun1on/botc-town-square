import { useEffect, useRef, useState } from "react";

const HOLD_MS = 1200;

// The last tap opens the next check-in at once. Holding the finished one briefly
// shows that tap landed and stops a double tap from confirming an unread prompt.
export function useCompletedRound(round: number | null): number | null {
  const [completed, setCompleted] = useState<number | null>(null);
  const previous = useRef(round);

  useEffect(() => {
    const last = previous.current;
    previous.current = round;
    if (last === null || round === null || last === round) {
      setCompleted(null);
      return;
    }
    setCompleted(last);
    const timeout = window.setTimeout(() => setCompleted(null), HOLD_MS);
    return () => window.clearTimeout(timeout);
  }, [round]);

  return completed;
}
