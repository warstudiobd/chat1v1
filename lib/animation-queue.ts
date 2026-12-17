"use client";

import { useCallback, useState } from "react";
import type { AnimationJob } from "@/lib/animation";

/** FIFO playback queue: one animation plays at a time, the rest wait their turn. */
export function useAnimationQueue(maxPending = 20) {
  const [queue, setQueue] = useState<AnimationJob[]>([]);

  const enqueue = useCallback(
    (job: AnimationJob) => setQueue((q) => [...q, job].slice(-maxPending)),
    [maxPending],
  );
  const done = useCallback(() => setQueue((q) => q.slice(1)), []);

  return { current: queue[0] ?? null, pending: queue.length - 1, enqueue, done };
}
