/**
 * Animation helpers shared by the stage, the queue, and the socket layer.
 * SVGA (.svga) plays with svga-web. Lottie .json plays with lottie-web.
 * Lottie .lottie (dotLottie zip) plays with @lottiefiles/dotlottie-web.
 */
export type AnimationFormat = "SVGA" | "LOTTIE_JSON" | "DOTLOTTIE";

export function detectFormat(url: string | null | undefined, declared?: string | null): AnimationFormat | null {
  if (!url) return null;
  if (declared === "SVGA") return "SVGA";
  const path = url.split("?")[0].toLowerCase();
  if (path.endsWith(".svga")) return "SVGA";
  if (path.endsWith(".lottie")) return "DOTLOTTIE";
  if (path.endsWith(".json")) return "LOTTIE_JSON";
  if (declared === "LOTTIE") return "LOTTIE_JSON";
  return null;
}

export type AnimationJob = {
  id: string;
  label: string;
  url: string;
  format: AnimationFormat;
};

/** Builds a job from a socket event, or returns null when there is nothing to play. */
export function jobFromEvent(p: {
  url?: string | null;
  animationType?: string | null;
  label: string;
}): AnimationJob | null {
  const format = detectFormat(p.url, p.animationType);
  if (!p.url || !format) return null;
  return { id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, label: p.label, url: p.url, format };
}
