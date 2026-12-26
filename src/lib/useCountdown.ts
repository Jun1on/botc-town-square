import { useEffect, useState } from "react";
import type { PublicView } from "@/engine/types";

type Timer = PublicView["timer"];

// Counts down from the server's remaining time, so a wrong device clock can't skew it.
export function useCountdown(timer: Timer | undefined): number | null {
  const [remaining, setRemaining] = useState<number | null>(timer?.remainingMs ?? null);

  useEffect(() => {
    const start = timer?.remainingMs ?? null;
    setRemaining(start);
    if (start === null || timer?.paused) return;
    const receivedAt = performance.now();
    const interval = window.setInterval(() => {
      setRemaining(Math.max(0, start - (performance.now() - receivedAt)));
    }, 250);
    return () => window.clearInterval(interval);
  }, [timer]);

  return remaining;
}
