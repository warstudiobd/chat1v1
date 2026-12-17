"use client";

import type { ReactNode } from "react";
import { detectFormat } from "@/lib/animation";
import { AnimationPlayer } from "./players";

/**
 * Avatar with an optional looping frame (.svga, .json, or .lottie) around it.
 * Without a frame URL it renders the avatar alone.
 */
export function AvatarFrameBadge({
  frameUrl,
  size = 56,
  children,
}: {
  frameUrl?: string | null;
  size?: number;
  children: ReactNode;
}) {
  const format = detectFormat(frameUrl);
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <div className="absolute inset-0 flex items-center justify-center overflow-hidden rounded-full">{children}</div>
      {frameUrl && format && (
        <div className="pointer-events-none absolute -inset-[18%]">
          <AnimationPlayer url={frameUrl} format={format} loop />
        </div>
      )}
    </div>
  );
}
