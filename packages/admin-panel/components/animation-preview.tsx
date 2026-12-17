"use client";

import { detectFormat } from "@/lib/animation";
import { AnimationPlayer } from "./players";

/** Plays the given animation right away, so admins can check it before saving. */
export function AnimationPreview({ url, declaredType }: { url: string | null | undefined; declaredType?: string | null }) {
  const format = detectFormat(url, declaredType);
  return (
    <div>
      <div className="preview">
        {url && format ? (
          <AnimationPlayer key={`${url}-${format}`} url={url} format={format} loop />
        ) : (
          <span className="muted">No animation yet. Upload a file or paste a URL.</span>
        )}
      </div>
      {url && !format && <p className="error">Unsupported file. Use .svga, .json, or .lottie.</p>}
    </div>
  );
}
