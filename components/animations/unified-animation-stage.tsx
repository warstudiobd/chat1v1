"use client";

import { useEffect } from "react";
import type { AnimationJob } from "@/lib/animation";
import { AnimationPlayer } from "./players";

/** Safety net: a stuck or broken animation is skipped after this long. */
const MAX_PLAY_MS = 8000;

/**
 * Full-screen overlay that plays the current job. Pointer events pass through,
 * so seats and controls stay clickable underneath.
 */
export function UnifiedAnimationStage({ job, onDone }: { job: AnimationJob | null; onDone: () => void }) {
  useEffect(() => {
    if (!job) return;
    const timer = setTimeout(onDone, MAX_PLAY_MS);
    return () => clearTimeout(timer);
  }, [job, onDone]);

  if (!job) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center" aria-hidden>
      <div className="h-64 w-64 max-w-[80vw]">
        <AnimationPlayer
          key={job.id}
          url={job.url}
          format={job.format}
          loop={false}
          onDone={onDone}
          onError={onDone}
        />
      </div>
    </div>
  );
}
